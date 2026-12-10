import {
  User,
  CustomerProfile,
  Address,
  WasteType,
  Pickup,
  EcoStats,
  RewardLedger,
  Achievement,
  ExchangeListing,
  ExchangeHub,
  Notification,
  Complaint,
} from './types';

const TOKEN_KEY = 'swms_token';

export function getToken(): string | null {
  return typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/** URL for the live notification stream. EventSource cannot send headers, so the token rides in the query. */
export function streamUrl(): string {
  return `/api/notifications/stream?token=${encodeURIComponent(getToken() ?? '')}`;
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`/api${endpoint}`, { ...options, headers });
  } catch {
    // The browser could not reach the server at all (no internet, DNS failure). It says only "Failed to fetch".
    throw new ApiError('Cannot reach the SWMS server. Check your internet connection and try again.', 0, 'NETWORK');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    if (res.status === 401 && token) {
      setToken(null);
      window.dispatchEvent(new Event('swms:signed-out'));
    }
    if (body.code === 'CONSENT_REQUIRED') window.dispatchEvent(new Event('swms:consent-required'));
    throw new ApiError(body.error || body.message || 'Request failed', res.status, body.code);
  }

  return res.json();
}

export interface ReverseGeocodeResult {
  formattedAddress: string;
  city: string;
  landmark?: string;
  line1?: string;
}

/** Turns an OpenStreetMap reverse-geocode answer into the fields of the address form. */
export function mapOsmAddress(data: any): ReverseGeocodeResult {
  const a = data?.address || {};
  return {
    formattedAddress: data?.display_name || '',
    city: a.city || a.town || a.village || a.state_district || '',
    landmark: a.neighbourhood || a.suburb || undefined,
    line1: [a.house_number, a.road].filter(Boolean).join(', ') || undefined,
  };
}

async function osmReverse(lat: number, lng: number): Promise<ReverseGeocodeResult> {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${lat}&lon=${lng}`);
  if (!res.ok) throw new ApiError('Address lookup failed', res.status);
  const out = mapOsmAddress(await res.json());
  if (!out.formattedAddress) throw new ApiError('No address found for this location', 404);
  return out;
}

export interface PrivacyNotice {
  version: string;
  effectiveDate: string;
  fiduciary: string;
  purposes: Array<{ id: string; required: boolean; label: string; description: string }>;
  dataWeCollect: Array<{ item: string; why: string }>;
  sharing: string[];
  retention: string[];
  rights: string[];
  grievance: { configured: boolean; name: string; email: string; address: string; responseDays: number };
}

export interface ConsentState {
  noticeVersion: string;
  required: boolean;
  purposes: Record<string, { granted: boolean; noticeVersion: string | null; at: string | null }>;
}

export const api = {
  // Auth
  requestOtp: (email: string) => request<{ success: boolean; message: string; resendCooldownSeconds: number; demoCode?: string }>('/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),

  verifyOtp: (email: string, code: string) => request<{
    success: boolean;
    userId: string;
    user: User;
    profile: CustomerProfile;
    needsOnboarding: boolean;
    token: string;
    consentRequired: boolean;
  }>('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  }),

  getSession: () => request<{
    user: User;
    profile: CustomerProfile;
    defaultAddress?: Address;
    needsOnboarding: boolean;
    consentRequired: boolean;
  }>('/auth/session'),

  // Privacy (DPDP)
  getPrivacyNotice: () => request<PrivacyNotice>('/privacy/notice'),
  getConsents: () => request<ConsentState>('/privacy/consents'),
  saveConsents: (purposes: Record<string, boolean>, source: 'signup' | 'privacy-centre') =>
    request<ConsentState>('/privacy/consents', { method: 'POST', body: JSON.stringify({ purposes, source }) }),
  exportMyData: () => request<Record<string, unknown>>('/privacy/export'),
  deleteMyAccount: () => request<{ success: boolean }>('/privacy/account', { method: 'DELETE' }),

  submitOnboarding: (data: {
    name: string;
    email?: string;
    avatarColor: string;
    propertyCategory: string;
    reminderPreference: string;
    address?: {
      label: string;
      line1: string;
      formatted: string;
      landmark?: string;
      instructions?: string;
      lat: number;
      lng: number;
    };
  }) => request<{ success: boolean; profile: CustomerProfile; bonusAwarded: boolean }>('/customer/onboarding', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Profile & Addresses
  getProfile: () => request<{ user: User; profile: CustomerProfile; stats: EcoStats }>('/customer/profile'),

  updateProfile: (data: Partial<CustomerProfile> & { phone?: string }) => request<{ success: boolean; profile: CustomerProfile }>('/customer/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),

  getAddresses: () => request<Address[]>('/customer/addresses'),

  createAddress: (data: Partial<Address>) => request<Address>('/customer/addresses', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  deleteAddress: (id: string) => request<{ success: boolean }>(`/customer/addresses/${id}`, {
    method: 'DELETE',
  }),

  // Waste Types & Pricing
  getWasteTypes: () => request<WasteType[]>('/waste-types'),

  getPricingQuote: (items: Array<{ wasteTypeId: string; bagSize: string; numberOfBags: number }>) => request<{
    totalMinor: number;
    totalEstimatedKg: number;
    totalEstimatedCo2Kg: number;
    items: any[];
  }>('/pricing/quote', {
    method: 'POST',
    body: JSON.stringify({ items }),
  }),

  // Pickups
  getPickups: (tab?: 'upcoming' | 'active' | 'history') => request<Pickup[]>(`/pickups${tab ? `?tab=${tab}` : ''}`),

  getPickupDetails: (id: string) => request<{
    pickup: Pickup;
    collector?: any;
    doorstepOtp?: { rawCode: string; expiresAt: string } | null;
  }>(`/pickups/${id}`),

  createPickup: (data: {
    addressId?: string;
    customAddress?: {
      label?: string;
      line1: string;
      formatted: string;
      landmark?: string;
      instructions?: string;
      lat: number;
      lng: number;
    };
    scheduledDate: string;
    scheduledSlot: string;
    paymentMode?: 'PAY_NOW' | 'PAY_LATER';
    notes?: string;
    items: Array<{ wasteTypeId: string; bagSize: string; numberOfBags: number }>;
  }) => request<Pickup>('/pickups', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  cancelPickup: (id: string, reason?: string) => request<Pickup>(`/pickups/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  }),

  getTrackingInfo: (id: string) => request<{
    pickup: Pickup;
    collector: any;
    currentLocation: { lat: number; lng: number; distanceKm: number; etaMinutes: number; lastUpdated: string };
    doorstepOtp?: { rawCode: string; expiresAt: string } | null;
  }>(`/pickups/${id}/tracking`),

  simulateCollector: (pickupId: string) => request<{ success: boolean; message: string }>('/collector/simulate', {
    method: 'POST',
    body: JSON.stringify({ pickupId }),
  }),

  markCollectorArrived: (pickupId: string) => request<{
    success: boolean;
    pickup: Pickup;
    doorstepOtp: { rawCode: string; expiresAt: string } | null;
  }>('/collector/arrived', {
    method: 'POST',
    body: JSON.stringify({ pickupId }),
  }),

  verifyDoorstepOtp: (pickupId: string, code: string) => request<{ success: boolean; pickup: Pickup }>('/collector/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ pickupId, code }),
  }),

  // Payments
  createPaymentOrder: (pickupId: string) => request<{
    orderId: string;
    amountMinor: number;
    currency: string;
    keyId: string;
    provider: 'RAZORPAY' | 'FAKE';
  }>('/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({ pickupId }),
  }),

  verifyPayment: (data: { orderId: string; paymentId: string; signature: string; pickupId: string }) => request<{
    success: boolean;
    paymentStatus: string;
  }>('/payments/verify', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  getPaymentHistory: () => request<any[]>('/payments/history'),

  // Rewards & Leaderboard
  getRewards: () => request<{
    stats: EcoStats;
    ledger: RewardLedger[];
    achievements: Achievement[];
  }>('/rewards'),

  getRewardCatalog: () => request<Array<{
    id: string;
    title: string;
    desc?: string;
    description: string;
    points: number;
    icon: string;
    partner: string;
    active: boolean;
  }>>('/rewards/catalog'),

  redeemReward: (rewardId: string) => request<{
    redemption: { voucherCode: string; points: number; createdAt: string; rewardId: string };
    balance: number;
    reward: { id: string; title: string; description: string; points: number; icon: string; partner: string };
  }>('/rewards/redeem', {
    method: 'POST',
    body: JSON.stringify({ rewardId }),
  }),

  getLeaderboard: () => request<{
    topThree: any[];
    list: any[];
    currentUserRank?: any;
  }>('/leaderboard'),

  // Exchange
  getExchangeListings: (params?: { material?: string; query?: string; lat?: number; lng?: number }) => {
    const sp = new URLSearchParams();
    if (params?.material) sp.set('material', params.material);
    if (params?.query) sp.set('query', params.query);
    if (params?.lat) sp.set('lat', params.lat.toString());
    if (params?.lng) sp.set('lng', params.lng.toString());
    return request<ExchangeListing[]>(`/exchange/listings?${sp.toString()}`);
  },

  createExchangeListing: (data: any) => request<ExchangeListing>('/exchange/listings', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  updateListingStatus: (id: string, status: string) => request<ExchangeListing>(`/exchange/listings/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  }),

  getExchangeHubs: (lat?: number, lng?: number) => {
    const sp = new URLSearchParams();
    if (lat) sp.set('lat', lat.toString());
    if (lng) sp.set('lng', lng.toString());
    return request<ExchangeHub[]>(`/exchange/hubs?${sp.toString()}`);
  },

  // Notifications
  getNotifications: () => request<{ notifications: Notification[]; unreadCount: number }>('/notifications'),

  markNotificationRead: (id: string) => request<{ success: boolean }>(`/notifications/${id}/read`, {
    method: 'POST',
  }),

  markAllNotificationsRead: () => request<{ success: boolean }>('/notifications/read-all', {
    method: 'POST',
  }),

  // Complaints
  getComplaints: () => request<Complaint[]>('/complaints'),

  createComplaint: (data: { category: string; description: string; pickupId?: string; attachments?: string[] }) => request<Complaint>('/complaints', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  advanceComplaintStatus: (complaintId: string, status: string, resolution?: string) => request<Complaint>('/dev/advance-complaint', {
    method: 'POST',
    body: JSON.stringify({ complaintId, status, resolution }),
  }),

  // Dev tools
  resetSeedData: () => request<{ success: boolean; message: string }>('/dev/reset-seed', {
    method: 'POST',
  }),

  reverseGeocode: async (lat: number, lng: number): Promise<ReverseGeocodeResult> => {
    try {
      return await request<ReverseGeocodeResult>('/geocode/reverse', { method: 'POST', body: JSON.stringify({ lat, lng }) });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) throw err;
      // The SWMS server could not answer (for example it is still starting or not updated yet): ask OpenStreetMap directly.
      return osmReverse(lat, lng);
    }
  },

  searchAddresses: (query: string) => request<{
    results: Array<{
      placeId: string | number;
      name: string;
      formatted: string;
      lat: number;
      lng: number;
    }>;
  }>(`/geocode/search?q=${encodeURIComponent(query)}`),
};
