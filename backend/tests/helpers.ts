import { signSessionToken } from '../server/auth';
import { hasRequiredConsent, recordConsents } from '../server/services/privacy-service';

/** Authorization header for a seeded customer, with the required consent already recorded. */
export function customerAuthHeader(userId: string): string {
  if (!hasRequiredConsent(userId)) recordConsents(userId, { SERVICE: true, AGE_18_PLUS: true }, 'signup');
  return `Bearer ${signSessionToken(userId)}`;
}
