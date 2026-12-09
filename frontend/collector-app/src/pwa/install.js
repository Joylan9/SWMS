import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";
import { detectBrowser, detectPlatform } from "./detect";
const DISMISS_KEY = "swms:install-dismissed-at";
const DISMISS_DAYS = 7;
let deferred = null;
let justInstalled = false;
const listeners = /* @__PURE__ */ new Set();
const emit = () => {
  snapshot = compute();
  listeners.forEach((l) => l());
};
function isStandalone() {
  return window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: window-controls-overlay)").matches || navigator.standalone === true;
}
function compute() {
  const platform = detectPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  const browser = detectBrowser(navigator.userAgent);
  const installed = justInstalled || isStandalone();
  const canPrompt = !!deferred && !installed;
  const manualInstall = !installed && !canPrompt && (platform === "ios" || platform === "desktop" && browser === "safari");
  return { platform, browser, installed, canPrompt, manualInstall };
}
let snapshot = compute();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    justInstalled = true;
    emit();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", emit);
}
function usePwaInstall() {
  const state = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => snapshot
  );
  return { ...state, install };
}
async function install() {
  if (!deferred) return "unavailable";
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  emit();
  return outcome;
}
function wasRecentlyDismissed() {
  const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
  return !!at && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1e3;
}
function dismissInstallPrompt() {
  localStorage.setItem(DISMISS_KEY, String(Date.now()));
}
function registerPwa() {
  if (!("serviceWorker" in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => registration.update().catch(() => {
      });
      setInterval(check, 30 * 60 * 1e3);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    }
  });
}
export {
  dismissInstallPrompt,
  install,
  registerPwa,
  usePwaInstall,
  wasRecentlyDismissed
};
