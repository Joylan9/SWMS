import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { detectBrowser, detectPlatform, type Browser, type Platform } from './detect';

export type { Browser, Platform };

/**
 * PWA install state shared by the install popup and the Install section.
 * `beforeinstallprompt` can fire before React mounts, so the listeners live at module level
 * and this file is imported from main.tsx.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallState {
  platform: Platform;
  browser: Browser;
  /** Already running as an installed app. */
  installed: boolean;
  /** The browser offered a native one-tap install. */
  canPrompt: boolean;
  /** No native prompt, but the user can still add it manually (iOS share sheet, Safari "Add to Dock"). */
  manualInstall: boolean;
}

const DISMISS_KEY = 'swms:install-dismissed-at';
const DISMISS_DAYS = 7;
// Set once the app is installed or opened as an app; cleared when the browser offers the install prompt again (it only does so while not installed).
const INSTALLED_KEY = 'swms:installed';
const remembered = () => localStorage.getItem(INSTALLED_KEY) === '1';

let deferred: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const emit = () => {
  snapshot = compute();
  listeners.forEach((l) => l());
};

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function compute(): InstallState {
  const platform = detectPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  const browser = detectBrowser(navigator.userAgent);
  const installed = justInstalled || isStandalone() || (remembered() && !deferred);
  const canPrompt = !!deferred && !installed;
  // iOS never fires beforeinstallprompt; macOS Safari 17+ can "Add to Dock".
  const manualInstall = !installed && !canPrompt && (platform === 'ios' || (platform === 'desktop' && browser === 'safari'));
  return { platform, browser, installed, canPrompt, manualInstall };
}

if (typeof window !== 'undefined' && isStandalone()) localStorage.setItem(INSTALLED_KEY, '1');

let snapshot: InstallState = compute();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // we show our own UI instead of the mini-infobar
    deferred = e as BeforeInstallPromptEvent;
    localStorage.removeItem(INSTALLED_KEY);
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    justInstalled = true;
    localStorage.setItem(INSTALLED_KEY, '1');
    emit();
  });
  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', emit);
}

export function usePwaInstall(): InstallState & { install: () => Promise<'accepted' | 'dismissed' | 'unavailable'> } {
  const state = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => snapshot,
  );
  return { ...state, install };
}

export async function install(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferred) return 'unavailable';
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; // a prompt event can only be used once
  if (outcome === 'accepted') localStorage.setItem(INSTALLED_KEY, '1');
  emit();
  return outcome;
}

export function wasRecentlyDismissed(): boolean {
  const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
  return !!at && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
}

export function dismissInstallPrompt(): void {
  localStorage.setItem(DISMISS_KEY, String(Date.now()));
}

/**
 * Registers the service worker. With `registerType: 'autoUpdate'` a new deploy is downloaded,
 * activated and the page reloads on its own. We also re-check every 30 minutes and whenever the
 * app comes back to the foreground, so installed copies pick up changes without a manual refresh.
 */
export function registerPwa(): void {
  if (!('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => registration.update().catch(() => {});
      setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    },
  });
}
