import { describe, expect, it } from 'vitest';
import { detectBrowser, detectPlatform } from './detect';

const UA = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0.6367.88 Mobile/15E148 Safari/604.1',
  ipadAsMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  androidChrome:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  samsung:
    'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36',
  windowsEdge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0',
  windowsFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
  macSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
};

describe('detectPlatform', () => {
  it('finds iPhone, Android and desktop', () => {
    expect(detectPlatform(UA.iphoneSafari, 'iPhone', 5)).toBe('ios');
    expect(detectPlatform(UA.androidChrome, 'Linux armv81', 5)).toBe('android');
    expect(detectPlatform(UA.windowsEdge, 'Win32', 0)).toBe('desktop');
  });

  it('treats a touch-capable Mac as an iPad, but a normal Mac as desktop', () => {
    expect(detectPlatform(UA.ipadAsMac, 'MacIntel', 5)).toBe('ios');
    expect(detectPlatform(UA.macSafari, 'MacIntel', 0)).toBe('desktop');
  });
});

describe('detectBrowser', () => {
  it('picks the real browser even though most UAs also say Chrome or Safari', () => {
    expect(detectBrowser(UA.windowsEdge)).toBe('edge');
    expect(detectBrowser(UA.samsung)).toBe('samsung');
    expect(detectBrowser(UA.iphoneChrome)).toBe('chrome');
    expect(detectBrowser(UA.androidChrome)).toBe('chrome');
    expect(detectBrowser(UA.windowsFirefox)).toBe('firefox');
    expect(detectBrowser(UA.iphoneSafari)).toBe('safari');
    expect(detectBrowser('curl/8.0')).toBe('other');
  });
});
