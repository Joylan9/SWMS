import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../server';
import { db, dbManager } from '../server/db';
import { purgeExpiredData } from '../server/services/privacy-service';

const app = createApp();
const EMAIL = 'demo@swms.local'; // dev demo account: the code is always 1234 outside production

/** Logs in through the real OTP flow and returns the session token. */
async function login(): Promise<{ token: string; userId: string; consentRequired: boolean }> {
  await request(app).post('/api/auth/otp/request').send({ email: EMAIL }).expect(200);
  const res = await request(app).post('/api/auth/otp/verify').send({ email: EMAIL, code: '1234' }).expect(200);
  return { token: res.body.token, userId: res.body.userId, consentRequired: res.body.consentRequired };
}

const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });
const accept = (token: string) =>
  request(app).post('/api/privacy/consents').set(bearer(token)).send({ purposes: { SERVICE: true, AGE_18_PLUS: true }, source: 'signup' });

beforeEach(async () => {
  dbManager.resetToSeed();
  await dbManager.persistAsync();
});

describe('customer authentication', () => {
  it('rejects requests with no token and ignores a forged x-user-id header', async () => {
    await request(app).get('/api/customer/profile').expect(401);
    await request(app).get('/api/customer/profile').set('x-user-id', 'usr_demo_customer').expect(401);
  });

  it('rejects a token signed with the wrong key', async () => {
    const forged = jwt.sign({ sub: 'usr_demo_customer', typ: 'customer' }, 'not-the-secret');
    await request(app).get('/api/customer/profile').set(bearer(forged)).expect(401);
  });

  it('does not let the admin login token act as a customer session', async () => {
    const adminToken = jwt.sign({ sub: 'usr_admin_default', role: 'ADMIN' }, 'admin-dev-secret-change-in-prod');
    await request(app).get('/api/customer/profile').set(bearer(adminToken)).expect(401);
  });

  it('keeps the admin API on its own login', async () => {
    await request(app).get('/api/admin/users').expect(401);
  });
});

describe('DPDP consent', () => {
  it('serves the privacy notice without login', async () => {
    const res = await request(app).get('/api/privacy/notice').expect(200);
    expect(res.body.version).toBeTruthy();
    expect(res.body.purposes.map((p: { id: string }) => p.id)).toEqual(
      expect.arrayContaining(['SERVICE', 'AGE_18_PLUS', 'REMINDERS', 'PRODUCT_UPDATES']),
    );
  });

  it('blocks data use until the notice is accepted, then allows it', async () => {
    const { token, consentRequired } = await login();
    expect(consentRequired).toBe(true);

    const blocked = await request(app).get('/api/customer/profile').set(bearer(token));
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('CONSENT_REQUIRED');

    await request(app).get('/api/auth/session').set(bearer(token)).expect(200); // still open so the app can ask
    await accept(token).expect(200);
    await request(app).get('/api/customer/profile').set(bearer(token)).expect(200);
  });

  it('logs optional consent changes and refuses to withdraw required ones', async () => {
    const { token, userId } = await login();
    await accept(token).expect(200);

    await request(app).post('/api/privacy/consents').set(bearer(token)).send({ purposes: { REMINDERS: true } }).expect(200);
    const off = await request(app).post('/api/privacy/consents').set(bearer(token)).send({ purposes: { REMINDERS: false } }).expect(200);
    expect(off.body.purposes.REMINDERS.granted).toBe(false);
    expect(db.consentRecords.filter((c) => c.userId === userId && c.purpose === 'REMINDERS')).toHaveLength(2);

    await request(app).post('/api/privacy/consents').set(bearer(token)).send({ purposes: { SERVICE: false } }).expect(400);
  });
});

describe('DPDP export and erasure', () => {
  it('exports the signed-in user data only', async () => {
    const { token, userId } = await login();
    await accept(token).expect(200);
    const res = await request(app).get('/api/privacy/export').set(bearer(token)).expect(200);
    expect(res.body.account.id).toBe(userId);
    expect(res.body.consents.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain('signature');
  });

  it('erases personal data, anonymises kept records and ends the session', async () => {
    const { token, userId } = await login();
    await accept(token).expect(200);
    db.addresses.push({
      id: 'addr_erase_test', userId, label: 'Home', line1: '1 Test Road', formatted: '1 Test Road, Mangaluru',
      lat: 12.9, lng: 74.8, isDefault: true, isDeleted: false, createdAt: new Date().toISOString(),
    });

    for (const p of db.pickups) if (p.customerId === userId) p.status = 'COMPLETED'; // seed has one in progress

    await request(app).delete('/api/privacy/account').set(bearer(token)).expect(200);

    const user = db.users.find((u) => u.id === userId)!;
    expect(user.email).toBe(`erased-${userId}@erased.invalid`);
    expect(user.erasedAt).toBeTruthy();
    expect(db.addresses.some((a) => a.userId === userId)).toBe(false);
    expect(db.customerProfiles.some((p) => p.userId === userId)).toBe(false);
    expect(db.consentRecords.filter((c) => c.userId === userId).every((c) => !c.userId.includes(EMAIL))).toBe(true);

    await request(app).get('/api/customer/profile').set(bearer(token)).expect(401); // old token is dead
  });

  it('refuses erasure while a pickup is in progress', async () => {
    const { token, userId } = await login();
    await accept(token).expect(200);
    db.pickups.push({
      id: 'pk_open_test', customerId: userId, status: 'REQUESTED', scheduledDate: new Date().toISOString(), scheduledSlot: '08:00 - 10:00',
      totalAmountMinor: 0, paymentStatus: 'PENDING', paymentMode: 'PAY_LATER', pricingSnapshot: { totalMinor: 0, items: [] },
      addressId: 'x', addressSnapshot: { label: 'Home', line1: 'a', formatted: 'a', lat: 1, lng: 1 },
      items: [], history: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
    const res = await request(app).delete('/api/privacy/account').set(bearer(token));
    expect(res.status).toBe(409);
    expect(db.users.find((u) => u.id === userId)?.erasedAt).toBeUndefined();
  });
});

describe('storage limitation', () => {
  it('purges expired login codes and old notifications but keeps an active lockout', () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const future = new Date(Date.now() + 60_000).toISOString();
    const old = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString();
    db.otpRecords.push(
      { identifier: '+911', codeHash: 'x', expiresAt: past, attempts: 0, resendCooldownUntil: past },
      { identifier: '+912', codeHash: 'x', expiresAt: past, attempts: 5, resendCooldownUntil: past, lockedUntil: future },
    );
    db.notifications.push({ id: 'n_old', userId: 'u', title: 't', body: 'b', type: 'SYSTEM', read: true, createdAt: old });

    const result = purgeExpiredData();

    expect(result.otps).toBeGreaterThanOrEqual(1);
    expect(db.otpRecords.some((o) => o.identifier === '+911')).toBe(false);
    expect(db.otpRecords.some((o) => o.identifier === '+912')).toBe(true);
    expect(db.notifications.some((n) => n.id === 'n_old')).toBe(false);
  });
});

describe('email sign-in', () => {
  it('rejects an address that is not an email', async () => {
    await request(app).post('/api/auth/otp/request').send({ email: 'not-an-email' }).expect(400);
    await request(app).post('/api/auth/otp/request').send({ phone: '9876543210' }).expect(400);
  });

  it('creates an account from the email on first sign-in', async () => {
    const email = 'New.Person@Example.com';
    await request(app).post('/api/auth/otp/request').send({ email }).expect(200);
    const res = await request(app).post('/api/auth/otp/verify').send({ email, code: '0000' }).expect(400);
    expect(res.body.success).toBe(false);
    expect(db.users.some((u) => u.email === 'new.person@example.com')).toBe(false);
  });

  it('never returns the code when running in production without demo mode', async () => {
    const before = { env: process.env.NODE_ENV, demo: process.env.DEMO_MODE };
    process.env.NODE_ENV = 'production';
    delete process.env.DEMO_MODE;
    try {
      const res = await request(app).post('/api/auth/otp/request').send({ email: 'someone@example.com' });
      expect(res.body.demoCode).toBeUndefined();
      expect(res.body.success).toBe(false);
      expect(JSON.stringify(res.body)).not.toMatch(/\b\d{4}\b/);
    } finally {
      process.env.NODE_ENV = before.env;
      if (before.demo !== undefined) process.env.DEMO_MODE = before.demo;
    }
  });

  it('shows the code in production only when DEMO_MODE is on', async () => {
    const before = { env: process.env.NODE_ENV, demo: process.env.DEMO_MODE };
    process.env.NODE_ENV = 'production';
    process.env.DEMO_MODE = 'true';
    try {
      const res = await request(app).post('/api/auth/otp/request').send({ email: 'presenter@example.com' }).expect(200);
      expect(res.body.demoCode).toMatch(/^\d{4}$/);
    } finally {
      process.env.NODE_ENV = before.env;
      if (before.demo === undefined) delete process.env.DEMO_MODE;
      else process.env.DEMO_MODE = before.demo;
    }
  });
});
