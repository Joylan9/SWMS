import crypto from 'crypto';
import { db, dbManager } from '../db';
import { smsAdapter, showDemoCodes } from '../adapters/sms';
import { emailEnabled, sendEmail } from '../adapters/email';
import { OtpRecord } from '../types';

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

/** Customers sign in with their email address; collectors (staff) still use their mobile number. */
export const DEMO_EMAIL = 'demo@swms.local';

export function normaliseIdentifier(raw: string): string {
  const value = String(raw ?? '').trim();
  if (value.includes('@')) return value.toLowerCase();
  const digits = value.replace(/\s+/g, '');
  return digits.startsWith('+91') ? digits : `+91${digits.replace(/^0+/, '')}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

/** Sends the code by email (Brevo) or SMS. With DEMO_MODE on, the code is also handed back so it can be shown on screen. */
async function deliverCode(identifier: string, otp: string): Promise<{ success: boolean; demoCode?: string }> {
  if (!identifier.includes('@')) return smsAdapter.sendOtp(identifier, otp);

  const sent = emailEnabled()
    ? await sendEmail({
        to: identifier,
        subject: 'Your SWMS sign-in code',
        text: `Your SWMS sign-in code is ${otp}. It works for 5 minutes. If you did not ask for it, you can ignore this email.`,
      })
    : false;
  const demo = showDemoCodes();
  if (!sent && demo) console.log(`[SWMS demo] Sign-in code for ${identifier}: ${otp}`);
  return { success: sent || demo, demoCode: demo ? otp : undefined };
}

export async function requestOtp(rawIdentifier: string): Promise<{
  success: boolean;
  message: string;
  resendCooldownSeconds: number;
  demoCode?: string;
}> {
  const identifier = normaliseIdentifier(rawIdentifier);

  const now = new Date();
  const existing = db.otpRecords.find((r) => r.identifier === identifier);

  // Check cooldown
  if (existing && new Date(existing.resendCooldownUntil) > now) {
    const remaining = Math.ceil((new Date(existing.resendCooldownUntil).getTime() - now.getTime()) / 1000);
    return {
      success: false,
      message: `Please wait ${remaining}s before requesting a new code.`,
      resendCooldownSeconds: remaining,
      demoCode: existing.demoCode,
    };
  }

  // Development: the demo account always gets 1234 so tests and local runs need no mail account.
  const isDev = process.env.NODE_ENV !== 'production';
  const isDemoAccount = identifier === DEMO_EMAIL || identifier.endsWith('9876543210');
  const otp = isDev && isDemoAccount ? '1234' : Math.floor(1000 + Math.random() * 9000).toString();

  const record: OtpRecord = {
    identifier,
    codeHash: hashOtp(otp),
    demoCode: showDemoCodes() ? otp : undefined,
    expiresAt: new Date(now.getTime() + 5 * 60 * 1000).toISOString(), // 5 min
    attempts: 0,
    resendCooldownUntil: new Date(now.getTime() + 30 * 1000).toISOString(), // 30 sec
  };

  if (existing) {
    Object.assign(existing, record);
  } else {
    db.otpRecords.push(record);
  }
  dbManager.persist();

  const delivery = await deliverCode(identifier, otp);
  if (!delivery.success) {
    return { success: false, message: 'We could not send the code right now. Please try again later.', resendCooldownSeconds: 0 };
  }

  return {
    success: true,
    message: identifier.includes('@') ? `We sent a code to ${identifier}.` : 'Verification code sent.',
    resendCooldownSeconds: 30,
    demoCode: delivery.demoCode,
  };
}

/** Checks and consumes a login code. Does not create or look up any account. */
export function checkOtp(rawIdentifier: string, inputCode: string): {
  success: boolean;
  message: string;
  identifier: string;
} {
  const identifier = normaliseIdentifier(rawIdentifier);

  const record = db.otpRecords.find((r) => r.identifier === identifier);
  if (!record) {
    return { success: false, message: 'No active code found. Please request a new code.', identifier };
  }

  const now = new Date();
  if (new Date(record.expiresAt) < now) {
    return { success: false, message: 'The code has expired. Please request a new code.', identifier };
  }

  if (record.attempts >= 5) {
    return { success: false, message: 'Too many failed attempts. Please request a new code.', identifier };
  }

  const inputHash = hashOtp(inputCode.trim());
  if (record.codeHash !== inputHash) {
    record.attempts += 1;
    dbManager.persist();
    return { success: false, message: `Invalid code. ${5 - record.attempts} attempts remaining.`, identifier };
  }

  // Clear the code so it cannot be used twice
  const idx = db.otpRecords.indexOf(record);
  if (idx > -1) {
    db.otpRecords.splice(idx, 1);
  }

  return { success: true, message: 'Verified', identifier };
}

export function verifyEmailOtp(email: string, inputCode: string): {
  success: boolean;
  message: string;
  userId?: string;
} {
  const checked = checkOtp(email, inputCode);
  if (!checked.success) return { success: false, message: checked.message };
  const address = checked.identifier;
  const now = new Date();

  // Find or create User
  let user = db.users.find((u) => u.email === address);
  if (!user) {
    const newUserId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    user = {
      id: newUserId,
      email: address,
      role: 'CUSTOMER',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    db.users.push(user);

    // Create empty profile
    db.customerProfiles.push({
      id: `prof_${Date.now()}`,
      userId: newUserId,
      name: null,
      email: address,
      avatarColor: '#3E8E41',
      propertyCategory: 'Apartment',
      reminderPreference: 'NONE',
      onboardingCompletedAt: null,
    });
  }

  dbManager.persist();
  return { success: true, message: 'Email verified successfully.', userId: user.id };
}

export function createDoorstepOtp(pickupId: string): { rawCode: string; expiresAt: string } {
  const rawCode = Math.floor(1000 + Math.random() * 9000).toString();
  const codeHash = hashOtp(rawCode);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 mins

  let existing = db.doorstepOtps.find((o) => o.pickupId === pickupId);
  if (existing) {
    existing.codeHash = codeHash;
    existing.rawCodeForDev = rawCode;
    existing.expiresAt = expiresAt;
    existing.attempts = 0;
  } else {
    db.doorstepOtps.push({
      id: `otp_ds_${Date.now()}`,
      pickupId,
      codeHash,
      rawCodeForDev: rawCode,
      expiresAt,
      attempts: 0,
      createdAt: new Date().toISOString(),
    });
  }
  dbManager.persist();
  return { rawCode, expiresAt };
}

export function verifyDoorstepOtp(pickupId: string, inputCode: string): { success: boolean; message: string } {
  const record = db.doorstepOtps.find((o) => o.pickupId === pickupId);
  if (!record) {
    return { success: false, message: 'No doorstep PIN assigned to this pickup.' };
  }

  if (new Date(record.expiresAt) < new Date()) {
    return { success: false, message: 'Doorstep PIN expired.' };
  }

  if (record.attempts >= 5) {
    return { success: false, message: 'Maximum attempts exceeded on doorstep PIN.' };
  }

  const inputHash = hashOtp(inputCode.trim());
  if (record.codeHash !== inputHash) {
    record.attempts += 1;
    dbManager.persist();
    return { success: false, message: 'Incorrect doorstep PIN.' };
  }

  db.doorstepOtps = db.doorstepOtps.filter((otp) => otp.pickupId !== pickupId);
  dbManager.persist();
  return { success: true, message: 'Doorstep PIN successfully verified.' };
}
