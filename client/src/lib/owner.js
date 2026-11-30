import { getToken } from './api.js';

// The dashboard address. Set VITE_ADMIN_PATH in Vercel (e.g. "gotham-hq-7f3k")
// to move it away from the obvious /admin. Default: /admin
const raw = (import.meta.env.VITE_ADMIN_PATH || 'admin').replace(/^\/+|\/+$/g, '');
export const ADMIN_BASE = `/${raw || 'admin'}`;
export const adminPath = (sub = '') => (sub ? `${ADMIN_BASE}/${sub}` : ADMIN_BASE);

const OWNER_KEY = 'pf_owner';

// Remembered after you sign in once on a device, so your site can show
// you the Dashboard button. Visitors never have this flag.
export function isOwnerDevice() {
  try {
    return localStorage.getItem(OWNER_KEY) === '1';
  } catch {
    return false;
  }
}
export function markOwnerDevice() {
  try {
    localStorage.setItem(OWNER_KEY, '1');
  } catch {
    /* ignore */
  }
}
export function forgetOwnerDevice() {
  try {
    localStorage.removeItem(OWNER_KEY);
  } catch {
    /* ignore */
  }
}

// True if a non-expired session token exists on this device.
// (The server still verifies every request; this only decides what to display.)
export function hasLiveSession() {
  const t = getToken();
  if (!t) return false;
  try {
    const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}
