import type { Browser, Platform } from './install';

export interface InstallGuide {
  id: 'android' | 'ios' | 'desktop' | 'apk';
  label: string;
  steps: string[];
}

export function guideFor(id: InstallGuide['id'], browser: Browser): InstallGuide {
  switch (id) {
    case 'ios':
      return {
        id,
        label: 'iPhone & iPad',
        steps: [
          browser === 'safari' || browser === 'other'
            ? 'Open this page in Safari.'
            : 'Open this page in Safari, Chrome or Edge on your iPhone or iPad.',
          'Tap the Share button (the square with an arrow pointing up) in the toolbar.',
          'Scroll down and tap "Add to Home Screen".',
          'Tap "Add". SWMS now opens from your home screen like any other app.',
        ],
      };
    case 'android':
      return {
        id,
        label: 'Android',
        steps: [
          'Open this page in Chrome, Edge or Samsung Internet.',
          'Tap "Install app" below, or open the browser menu (three dots) and choose "Install app" or "Add to Home screen".',
          'Confirm. The SWMS icon appears on your home screen and in your app drawer.',
        ],
      };
    case 'desktop':
      return {
        id,
        label: 'Desktop',
        steps: [
          browser === 'safari'
            ? 'In Safari on macOS 14 or later, choose File > Add to Dock.'
            : 'Use Chrome or Edge on Windows, macOS, Linux or ChromeOS.',
          browser === 'safari'
            ? 'Confirm the name and click Add. SWMS opens in its own window.'
            : 'Click "Install app" below, or the install icon at the right end of the address bar.',
          'SWMS opens in its own window and can be pinned to your taskbar or dock.',
        ],
      };
    case 'apk':
      return {
        id,
        label: 'Android APK',
        steps: [
          'Download the APK file with the button below.',
          'Open it. If asked, allow installs from this source in Android settings.',
          'Tap Install. The app updates itself whenever SWMS is updated, so no new download is needed.',
        ],
      };
  }
}

export function guideIdForPlatform(platform: Platform): InstallGuide['id'] {
  return platform;
}
