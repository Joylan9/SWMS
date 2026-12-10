import { getToken, clearSession } from './store.js';

const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const url = `${BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    // No internet or a DNS failure: the browser only says "Failed to fetch".
    throw new Error('Cannot reach the SWMS server. Check your internet connection and try again.');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && token) {
      clearSession();
      window.dispatchEvent(new Event('swms:collector-signed-out'));
    }
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Sign in ──────────────────────────────────────────────────────────────────
export const requestLoginCode = (phone) =>
  request('/collector/auth/request', { method: 'POST', body: JSON.stringify({ phone }) });

export const verifyLoginCode = (phone, code) =>
  request('/collector/auth/verify', { method: 'POST', body: JSON.stringify({ phone, code }) });

// ─── Pickups (the server returns only pickups assigned to the signed-in collector) ──
export const getAllPickups = () => request('/collector/pickups');

export const getPickup = async (id) => {
  const res = await request(`/collector/pickups/${id}`);
  return res.pickup || res;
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

// ─── Live updates ─────────────────────────────────────────────────────────────
// EventSource cannot send headers, so the token goes in the query string.
export function openStream() {
  return new EventSource(`${BASE}/collector/stream?token=${encodeURIComponent(getToken())}`);
}

// ─── Formatting Helpers ───────────────────────────────────────────────────────
export const fmt = {
  rupees: (paise) => `₹${(Number(paise || 0) / 100).toFixed(2)}`,
  date:   (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''),
  time:   (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''),
};
