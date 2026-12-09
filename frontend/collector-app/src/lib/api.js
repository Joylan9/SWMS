// ─── Collector API Client ─────────────────────────────────────────────────────
// Proxies through Vite to http://localhost:3000

const BASE = import.meta.env.VITE_API_URL || '/api';
const COLLECTOR_USER_ID = 'usr_demo_customer';

async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': COLLECTOR_USER_ID,
    ...(options.headers || {}),
  };
  const url = `${BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Pickups ──────────────────────────────────────────────────────────────────
export const getAllPickups = async () => {
  try {
    return await request('/collector/pickups');
  } catch {
    return await request('/pickups');
  }
};

export const getPickup = async (id) => {
  try {
    const res = await request(`/collector/pickups/${id}`);
    return res.pickup || res;
  } catch {
    const res = await request(`/pickups/${id}`);
    return res.pickup || res;
  }
};

/** Starts the animated driving simulation in backend & customer app */
export const simulateDrive = (pickupId) =>
  request('/collector/simulate', {
    method: 'POST',
    body: JSON.stringify({ pickupId }),
  });

/** Immediately marks arrived at doorstep & triggers OTP generation */
export const markArrived = (pickupId) =>
  request('/collector/arrived', {
    method: 'POST',
    body: JSON.stringify({ pickupId }),
  });

/** Verifies customer OTP code and completes the pickup */
export const verifyDoorstepOtp = (pickupId, code) =>
  request('/collector/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ pickupId, code }),
  });

// ─── Notifications & SSE ──────────────────────────────────────────────────────
export const getNotifications = () => request('/notifications');
export const markAllRead      = () => request('/notifications/read-all', { method: 'POST' });

export function openStream() {
  return new EventSource(`${BASE}/notifications/stream?userId=${COLLECTOR_USER_ID}`);
}

// ─── Formatting Helpers ───────────────────────────────────────────────────────
export const fmt = {
  rupees: (paise) => `₹${(Number(paise || 0) / 100).toFixed(2)}`,
  date:   (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''),
  time:   (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''),
};
