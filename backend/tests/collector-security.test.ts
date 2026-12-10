import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../server';
import { dbManager } from '../server/db';
import { realtimeBus } from '../server/realtime';
import { customerAuthHeader } from './helpers';

const app = createApp();
const RAJESH = '+919845012345'; // col_rajesh owns pk_active_current and pk_completed_1
const FARHAN = '+919845098765';

async function collectorLogin(phone: string): Promise<string> {
  const r = await request(app).post('/api/collector/auth/request').send({ phone }).expect(200);
  const v = await request(app).post('/api/collector/auth/verify').send({ phone, code: r.body.demoCode }).expect(200);
  return `Bearer ${v.body.token}`;
}

beforeEach(async () => {
  dbManager.resetToSeed();
  await dbManager.persistAsync();
});

describe('collector authentication', () => {
  it('rejects anonymous callers and a forged x-user-id', async () => {
    await request(app).get('/api/collector/pickups').expect(401);
    await request(app).get('/api/collector/pickups').set('x-user-id', 'usr_demo_customer').expect(401);
    await request(app).post('/api/collector/arrived').send({ pickupId: 'pk_active_current' }).expect(401);
  });

  it('does not reveal whether a phone number belongs to a collector', async () => {
    const unknown = await request(app).post('/api/collector/auth/request').send({ phone: '9000000000' }).expect(200);
    const known = await request(app).post('/api/collector/auth/request').send({ phone: RAJESH }).expect(200);
    expect(unknown.body.message).toBe(known.body.message);
    expect(unknown.body.demoCode).toBeUndefined();
  });

  it('refuses a customer login code on the collector login', async () => {
    await request(app).post('/api/auth/otp/request').send({ email: 'demo@swms.local' }).expect(200);
    await request(app).post('/api/collector/auth/verify').send({ phone: '9876543210', code: '1234' }).expect(400);
  });

  it('lets a collector see only pickups assigned to them', async () => {
    const rajesh = await collectorLogin(RAJESH);
    const mine = await request(app).get('/api/collector/pickups').set('Authorization', rajesh).expect(200);
    expect(mine.body.length).toBeGreaterThan(0);
    expect(mine.body.every((p: { collectorId: string }) => p.collectorId === 'col_rajesh')).toBe(true);

    const farhan = await collectorLogin(FARHAN);
    const theirs = await request(app).get('/api/collector/pickups').set('Authorization', farhan).expect(200);
    expect(theirs.body.some((p: { id: string }) => p.id === 'pk_active_current')).toBe(false);
    await request(app).get('/api/collector/pickups/pk_active_current').set('Authorization', farhan).expect(404);
    await request(app).post('/api/collector/arrived').set('Authorization', farhan).send({ pickupId: 'pk_active_current' }).expect(404);
  });

  it('lets a customer drive their own pickup in the development demo only', async () => {
    const owner = customerAuthHeader('usr_demo_customer');
    const res = await request(app).post('/api/collector/arrived').set('Authorization', owner).send({ pickupId: 'pk_active_current' });
    expect(res.status).toBe(200);
    expect(res.body.pickup.status).toBe('ARRIVED');
  });

  it('does not accept a customer token for a pickup that is not theirs', async () => {
    const other = customerAuthHeader('usr_demo_customer');
    await request(app).post('/api/collector/arrived').set('Authorization', other).send({ pickupId: 'does-not-exist' }).expect(401);
  });
});

describe('realtime privacy', () => {
  function fakeClient() {
    const writes: string[] = [];
    return { res: { write: (s: string) => writes.push(s), setHeader() {}, flushHeaders() {} } as never, writes };
  }

  it('never sends staff broadcasts (including doorstep PINs) to customer streams', () => {
    const customer = fakeClient();
    const collector = fakeClient();
    const off1 = realtimeBus.registerClient('usr_a', customer.res, 'customer');
    const off2 = realtimeBus.registerClient('collector:col_rajesh', collector.res, 'collector');

    realtimeBus.broadcast('doorstep_pin_generated', { pickupId: 'p1' });
    realtimeBus.emitToUser('usr_a', 'notification', { hello: 'only me' });

    expect(customer.writes.join('')).not.toContain('doorstep_pin_generated');
    expect(customer.writes.join('')).toContain('only me');
    expect(collector.writes.join('')).toContain('doorstep_pin_generated');
    off1();
    off2();
  });
});
