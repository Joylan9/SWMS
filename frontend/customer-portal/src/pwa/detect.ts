export type Platform = 'ios' | 'android' | 'desktop';
export type Browser = 'safari' | 'chrome' | 'edge' | 'firefox' | 'samsung' | 'other';

/** iPadOS 13+ reports itself as a Mac, so a touch-capable "MacIntel" is an iPad. */
export function detectPlatform(ua: string, navPlatform: string, maxTouchPoints: number): Platform {
  if (/iPhone|iPad|iPod/i.test(ua) || (navPlatform === 'MacIntel' && maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

/** Order matters: Edge, Samsung and Chrome iOS all contain "Chrome" or "Safari" in their UA. */
export function detectBrowser(ua: string): Browser {
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/Edg(e|A|iOS)?\//i.test(ua)) return 'edge';
  if (/Firefox|FxiOS/i.test(ua)) return 'firefox';
  if (/Chrome|CriOS/i.test(ua)) return 'chrome';
  if (/Safari/i.test(ua)) return 'safari';
  return 'other';
}
