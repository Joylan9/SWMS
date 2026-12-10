import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db';
import { requestOtp, checkOtp } from './services/otp-service';
import { showDemoCodes } from './adapters/sms';
import { realtimeBus } from './realtime';
import { SESSION_SECRET, userIdFromToken } from './auth';

type CollectorRequest = Request & { collectorId?: string; userId?: string };

const isProduction = () => process.env.NODE_ENV === 'production';

function normalise(phone: string): string {
  let p = String(phone || '').trim().replace(/\s+/g, '');
  if (!p.startsWith('+91')) p = `+91${p.replace(/^0+/, '')}`;
  return p;
}

function signCollectorToken(collectorId: string): string {
  return jwt.sign({ sub: collectorId, typ: 'collector' }, SESSION_SECRET, { expiresIn: '12h' });
}

function collectorIdFromToken(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SESSION_SECRET) as { sub?: string; typ?: string };
    if (payload.typ !== 'collector' || !payload.sub) return null;
    return db.collectors.some((c) => c.id === payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}

function readToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  // EventSource cannot send headers, so the live stream passes the token in the query string.
  if (req.path === '/stream' && typeof req.query.token === 'string') return req.query.token;
  return undefined;
}

/** Demo-only calls a customer's own browser makes to drive the "collector" in development builds. */
const DEV_CUSTOMER_PATHS = new Set(['/simulate', '/arrived', '/verify-otp']);

/** Gate for /collector/*. Login routes are open; everything else needs a collector token. */
export function collectorAuth(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'POST' && (req.path === '/auth/request' || req.path === '/auth/verify')) return next();

  const token = readToken(req);
  const collectorId = collectorIdFromToken(token);
  if (collectorId) {
    (req as CollectorRequest).collectorId = collectorId;
    return next();
  }

  // Development only: the customer app's demo tracking screen can drive its own pickup.
  if (!isProduction() && req.method === 'POST' && DEV_CUSTOMER_PATHS.has(req.path)) {
    const userId = userIdFromToken(token);
    const pickup = db.pickups.find((p) => p.id === req.body?.pickupId);
    if (userId && pickup && pickup.customerId === userId) {
      (req as CollectorRequest).userId = userId;
      return next();
    }
  }

  return res.status(401).json({ error: 'Please sign in again.', code: 'UNAUTHENTICATED' });
}

/** A collector may act only on pickups assigned to them. Customer demo callers were already matched to their own pickup. */
export function canActOnPickup(req: Request, pickup: { collectorId?: string | null }): boolean {
  const collectorId = (req as CollectorRequest).collectorId;
  return collectorId ? pickup.collectorId === collectorId : true;
}

export function getCollectorId(req: Request): string | undefined {
  return (req as CollectorRequest).collectorId;
}

export async function collectorLoginRequest(req: Request, res: Response) {
  const phone = normalise(req.body?.phone);
  const collector = db.collectors.find((c) => c.phone === phone);
  // Same answer whether or not the number is registered, so the list of collectors cannot be probed.
  if (!collector) {
    return res.json({ success: true, message: 'If this number is registered, a code has been sent.', resendCooldownSeconds: 30 });
  }
  const result = await requestOtp(phone);
  return res.json({
    success: result.success,
    message: result.success ? 'If this number is registered, a code has been sent.' : result.message,
    resendCooldownSeconds: result.resendCooldownSeconds,
    ...(showDemoCodes() ? { demoCode: result.demoCode } : {}),
  });
}

export function collectorLoginVerify(req: Request, res: Response) {
  const { phone, code } = req.body || {};
  if (!phone || !code) return res.status(400).json({ error: 'Phone and code are required' });
  const checked = checkOtp(phone, String(code));
  const collector = checked.success ? db.collectors.find((c) => c.phone === checked.identifier) : undefined;
  if (!checked.success || !collector) {
    return res.status(400).json({ success: false, error: checked.success ? 'That code did not work.' : checked.message });
  }
  return res.json({ success: true, token: signCollectorToken(collector.id), collector });
}

export function collectorStream(req: Request, res: Response) {
  const collectorId = getCollectorId(req)!;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  const unregister = realtimeBus.registerClient(`collector:${collectorId}`, res, 'collector');
  req.on('close', () => unregister());
}
