function detectPlatform(ua, navPlatform, maxTouchPoints) {
  if (/iPhone|iPad|iPod/i.test(ua) || navPlatform === "MacIntel" && maxTouchPoints > 1) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}
function detectBrowser(ua) {
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Edg(e|A|iOS)?\//i.test(ua)) return "edge";
  if (/Firefox|FxiOS/i.test(ua)) return "firefox";
  if (/Chrome|CriOS/i.test(ua)) return "chrome";
  if (/Safari/i.test(ua)) return "safari";
  return "other";
}
export {
  detectBrowser,
  detectPlatform
};
