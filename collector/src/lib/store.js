// ─── Auth Session Store ───────────────────────────────────────────────────────
// Persists collector session in localStorage

const SESSION_KEY = 'swms_collector_session';

/** @returns {{ userId: string, phone: string, collectorId: string, name: string, photoUrl: string, vehicleType: string } | null} */
export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** @param {{ userId: string, phone: string, collectorId: string, name?: string, photoUrl?: string, vehicleType?: string }} session */
export function setSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function isAuthenticated() {
  return !!getSession();
}
