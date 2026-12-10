import { db, dbManager } from '../db';
import type { ConsentPurpose, ConsentRecord, PickupStatus } from '../types';

/**
 * DPDP Act 2023 support: privacy notice, consent log, data export, erasure, retention.
 * Bump NOTICE_VERSION whenever the notice text or purposes change; users are then asked again.
 */
export const NOTICE_VERSION = '2026-12-10';

const REQUIRED: ConsentPurpose[] = ['SERVICE', 'AGE_18_PLUS'];
const ALL_PURPOSES: ConsentPurpose[] = ['SERVICE', 'AGE_18_PLUS', 'REMINDERS', 'PRODUCT_UPDATES'];

const NOTIFICATION_RETENTION_DAYS = 90;
const OPEN_PICKUP: PickupStatus[] = ['REQUESTED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'COLLECTING', 'COLLECTED', 'VERIFIED'];

export function getPrivacyNotice() {
  const officerEmail = process.env.GRIEVANCE_EMAIL || '';
  return {
    version: NOTICE_VERSION,
    effectiveDate: '2026-12-09',
    fiduciary: 'SWMS (Smart Waste Management System), Mangaluru',
    purposes: [
      {
        id: 'SERVICE',
        required: true,
        label: 'Run my waste pickups',
        description:
          'Use my email address, name, addresses and pickup history to book and complete pickups, contact me about them, take payment, give reward points and handle complaints.',
      },
      { id: 'AGE_18_PLUS', required: true, label: 'I am 18 years or older', description: 'SWMS is for adults. If you are under 18, a parent or guardian must use the app instead.' },
      {
        id: 'REMINDERS',
        required: false,
        label: 'Pickup reminders',
        description: 'Send me reminders about upcoming pickups by app notification or SMS.',
      },
      {
        id: 'PRODUCT_UPDATES',
        required: false,
        label: 'News and offers',
        description: 'Tell me about new features, rewards and offers. We do not send these yet; your choice is recorded for when we do.',
      },
    ],
    dataWeCollect: [
      { item: 'Phone number', why: 'To log you in with a one-time code and to contact you about pickups.' },
      { item: 'Name, email and home type', why: 'To address you and plan the pickup. Email is optional.' },
      { item: 'Pickup addresses and map position', why: 'So the collector can find you. You choose and can delete saved addresses.' },
      { item: 'Pickup, payment and reward history', why: 'To show your history, take payment and give reward points. Card details go to Razorpay and never reach us.' },
      { item: 'Complaints and scrap listings you post', why: 'To resolve your complaint and to show your listing to nearby users.' },
    ],
    sharing: [
      'Your assigned collector sees your name, address and pickup details for that pickup only.',
      'Razorpay processes online payments. MSG91 delivers SMS codes when SMS is switched on. Brevo sends confirmation emails if you gave an email address.',
      'Map lookups send an address or coordinates to OpenStreetMap services (and Google Maps if enabled) to find your location and the route.',
      'Our hosting and database providers store the data for us. We do not sell your data.',
    ],
    retention: [
      'Login codes are deleted when used or after 5 minutes.',
      'Doorstep PINs are deleted once used or after 30 minutes.',
      `Notifications are deleted after ${NOTIFICATION_RETENTION_DAYS} days.`,
      'When you delete your account we remove your profile, addresses, rewards, complaints, listings and notifications and replace your email address with a placeholder.',
      'We keep pickup and payment records, with your name and address removed, for as long as Indian tax and accounting law requires.',
      'We keep a record of your consent choices, without personal details, to prove what you agreed to.',
    ],
    rights: [
      'See what we hold about you (Export my data).',
      'Correct your details (Profile).',
      'Withdraw optional consents at any time (Privacy centre). It is as easy as giving them.',
      'Delete your account and data (Privacy centre).',
      'Make a complaint to our Grievance Officer, then to the Data Protection Board of India if you are not satisfied.',
      'Nominate someone to exercise these rights for you if you die or cannot act.',
    ],
    grievance: {
      configured: Boolean(officerEmail),
      name: process.env.GRIEVANCE_OFFICER_NAME || 'To be announced',
      email: officerEmail || 'Not yet published',
      address: process.env.GRIEVANCE_ADDRESS || 'Mangaluru, Karnataka',
      responseDays: 30,
    },
  };
}

function latest(userId: string, purpose: ConsentPurpose): ConsentRecord | undefined {
  let found: ConsentRecord | undefined;
  for (const r of db.consentRecords) {
    if (r.userId === userId && r.purpose === purpose && (!found || r.createdAt >= found.createdAt)) found = r;
  }
  return found;
}

export function hasRequiredConsent(userId: string): boolean {
  return REQUIRED.every((p) => {
    const r = latest(userId, p);
    return r?.granted === true && r.noticeVersion === NOTICE_VERSION;
  });
}

export function currentConsents(userId: string) {
  return {
    noticeVersion: NOTICE_VERSION,
    required: hasRequiredConsent(userId),
    purposes: Object.fromEntries(
      ALL_PURPOSES.map((p) => {
        const r = latest(userId, p);
        return [p, { granted: r?.granted === true, noticeVersion: r?.noticeVersion ?? null, at: r?.createdAt ?? null }];
      }),
    ),
  };
}

/** Appends to the consent log. Required purposes can be granted but not withdrawn; withdrawing them means deleting the account. */
export function recordConsents(
  userId: string,
  changes: Partial<Record<ConsentPurpose, boolean>>,
  source: ConsentRecord['source'],
): void {
  const now = new Date().toISOString();
  for (const [purpose, granted] of Object.entries(changes) as [ConsentPurpose, unknown][]) {
    if (!ALL_PURPOSES.includes(purpose)) throw new Error(`Unknown purpose: ${purpose}`);
    if (typeof granted !== 'boolean') throw new Error(`Consent for ${purpose} must be true or false`);
    if (REQUIRED.includes(purpose) && !granted) {
      throw new Error('Required consent cannot be withdrawn. Delete your account instead.');
    }
    db.consentRecords.push({
      id: `cns_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId,
      purpose,
      granted,
      noticeVersion: NOTICE_VERSION,
      source,
      createdAt: now,
    });
  }
  dbManager.persist();
}

export function exportUserData(userId: string) {
  const user = db.users.find((u) => u.id === userId);
  const pickups = db.pickups.filter((p) => p.customerId === userId);
  return {
    exportedAt: new Date().toISOString(),
    noticeVersion: NOTICE_VERSION,
    account: user ? { id: user.id, email: user.email ?? null, phone: user.phone ?? null, createdAt: user.createdAt } : null,
    profile: db.customerProfiles.find((p) => p.userId === userId) ?? null,
    addresses: db.addresses.filter((a) => a.userId === userId),
    pickups,
    payments: db.payments.filter((p) => p.userId === userId).map(({ signature: _signature, ...rest }) => rest),
    rewardLedger: db.rewardLedgers.filter((r) => r.userId === userId),
    rewardRedemptions: db.rewardRedemptions.filter((r) => r.userId === userId),
    achievements: db.customerAchievements.filter((a) => a.userId === userId),
    exchangeListings: db.exchangeListings.filter((l) => l.sellerId === userId),
    complaints: db.complaints.filter((c) => c.customerId === userId),
    notifications: db.notifications.filter((n) => n.userId === userId),
    consents: db.consentRecords.filter((c) => c.userId === userId),
  };
}

export function eraseUser(userId: string): { ok: true } | { ok: false; reason: string } {
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.erasedAt) return { ok: false, reason: 'Account not found.' };

  const inProgress = db.pickups.some((p) => p.customerId === userId && OPEN_PICKUP.includes(p.status));
  if (inProgress) return { ok: false, reason: 'You have a pickup in progress. Cancel it or let it finish, then delete your account.' };

  const pickupIds = new Set(db.pickups.filter((p) => p.customerId === userId).map((p) => p.id));

  // Pickups and payments stay for tax records, but lose everything that identifies the person.
  for (const p of db.pickups) {
    if (p.customerId !== userId) continue;
    p.addressSnapshot = { label: 'Erased', line1: '', formatted: '', lat: 0, lng: 0 };
    p.notes = undefined;
    for (const h of p.history) h.notes = undefined;
  }

  db.customerProfiles = db.customerProfiles.filter((p) => p.userId !== userId);
  db.addresses = db.addresses.filter((a) => a.userId !== userId);
  db.doorstepOtps = db.doorstepOtps.filter((o) => !pickupIds.has(o.pickupId));
  db.notifications = db.notifications.filter((n) => n.userId !== userId);
  db.complaints = db.complaints.filter((c) => c.customerId !== userId);
  db.exchangeListings = db.exchangeListings.filter((l) => l.sellerId !== userId);
  db.rewardLedgers = db.rewardLedgers.filter((r) => r.userId !== userId);
  db.rewardRedemptions = db.rewardRedemptions.filter((r) => r.userId !== userId);
  db.customerAchievements = db.customerAchievements.filter((a) => a.userId !== userId);
  db.otpRecords = db.otpRecords.filter((o) => o.identifier !== user.email);

  user.email = `erased-${user.id}@erased.invalid`;
  user.phone = undefined;
  user.erasedAt = new Date().toISOString();
  user.updatedAt = user.erasedAt;

  // Withdraw every consent in the log so the record shows the account is closed.
  const now = user.erasedAt;
  for (const purpose of ALL_PURPOSES) {
    db.consentRecords.push({
      id: `cns_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId,
      purpose,
      granted: false,
      noticeVersion: NOTICE_VERSION,
      source: 'privacy-centre',
      createdAt: now,
    });
  }
  dbManager.persist();
  return { ok: true };
}

/** Storage limitation: remove short-lived data nobody needs any more. Safe to call repeatedly. */
export function purgeExpiredData(now = new Date()): { otps: number; doorstepPins: number; notifications: number } {
  const nowIso = now.toISOString();
  const cutoff = new Date(now.getTime() - NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const otps = db.otpRecords.length;
  // Keep a record while its resend cooldown or brute-force lockout is still running.
  db.otpRecords = db.otpRecords.filter(
    (o) => o.expiresAt > nowIso || o.resendCooldownUntil > nowIso || (o.lockedUntil ?? '') > nowIso,
  );
  const pins = db.doorstepOtps.length;
  db.doorstepOtps = db.doorstepOtps.filter((o) => o.expiresAt > nowIso);
  const notifications = db.notifications.length;
  db.notifications = db.notifications.filter((n) => n.createdAt > cutoff);

  const result = {
    otps: otps - db.otpRecords.length,
    doorstepPins: pins - db.doorstepOtps.length,
    notifications: notifications - db.notifications.length,
  };
  if (result.otps || result.doorstepPins || result.notifications) dbManager.persist();
  return result;
}
