import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db';
import { hasRequiredConsent } from './services/privacy-service';

const isProduction = process.env.NODE_ENV === 'production';

// Fail fast instead of silently signing sessions with a publicly known key.
export const SESSION_SECRET =
  process.env.SESSION_SECRET || (isProduction ? '' : 'swms-dev-session-secret-not-for-production');
if (!SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be set when NODE_ENV=production');
}

const SESSION_TTL = '7d';

export function signSessionToken(userId: string): string {
  return jwt.sign({ sub: userId, typ: 'customer' }, SESSION_SECRET, { expiresIn: SESSION_TTL });
}

/** Returns the user id for a valid, non-erased customer token, otherwise null. */
export function userIdFromToken(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SESSION_SECRET) as { sub?: string; typ?: string };
    if (payload.typ !== 'customer' || !payload.sub) return null;
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user || user.role !== 'CUSTOMER' || user.erasedAt) return null;
    return user.id;
  } catch {
    return null;
  }
}

function readToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  // EventSource cannot send headers, so the live stream passes the token in the query string.
  if (req.path === '/notifications/stream' && typeof req.query.token === 'string') return req.query.token;
  return undefined;
}

/** Routes that must work without a customer session. */
const PUBLIC: Array<[method: string, test: (path: string) => boolean]> = [
  ['POST', (p) => p === '/auth/otp/request' || p === '/auth/otp/verify'],
  ['GET', (p) => p === '/privacy/notice' || p === '/waste-types'],
  ['POST', (p) => p === '/webhooks/razorpay'], // verified by Razorpay signature instead
  ['*', (p) => p.startsWith('/admin/')], // admin API has its own JWT login (admin-routes.ts)
  ['*', (p) => p.startsWith('/collector/')], // collector app; has no login yet
  ['*', (p) => p.startsWith('/dev/')], // blocked in production by its own guard
];

/** Authenticates the customer and blocks data use until the current privacy notice is accepted. */
export function customerAuth(req: Request, res: Response, next: NextFunction) {
  if (PUBLIC.some(([method, test]) => (method === '*' || method === req.method) && test(req.path))) {
    return next();
  }

  const userId = userIdFromToken(readToken(req));
  if (!userId) return res.status(401).json({ error: 'Please sign in again.', code: 'UNAUTHENTICATED' });
  (req as Request & { userId?: string }).userId = userId;

  // Consent and session lookups stay open so the app can ask for consent before anything else.
  const open = req.path === '/auth/session' || req.path.startsWith('/privacy/');
  if (!open && !hasRequiredConsent(userId)) {
    return res.status(403).json({ error: 'Please review and accept the privacy notice to continue.', code: 'CONSENT_REQUIRED' });
  }
  next();
}

export function getAuthUserId(req: Request): string {
  const userId = (req as Request & { userId?: string }).userId;
  if (!userId) throw new Error('getAuthUserId called on an unauthenticated route');
  return userId;
}
