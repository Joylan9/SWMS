import { useState } from 'react';
import { Check, Download, Laptop, RefreshCw, Smartphone, Tablet, WifiOff, Zap } from 'lucide-react';
import { usePwaInstall } from './install';
import { guideFor, guideIdForPlatform, type InstallGuide } from './installSteps';

const APK_URL = import.meta.env.VITE_APK_URL as string | undefined;

const TABS: { id: InstallGuide['id']; icon: typeof Smartphone }[] = [
  { id: 'android', icon: Smartphone },
  { id: 'ios', icon: Tablet },
  { id: 'desktop', icon: Laptop },
  { id: 'apk', icon: Download },
];

const BENEFITS = [
  { icon: Zap, title: 'Instant launch', text: 'Opens from your home screen, full screen.' },
  { icon: WifiOff, title: 'Works offline', text: 'The app shell loads even with a weak signal.' },
  { icon: RefreshCw, title: 'Always current', text: 'Updates install themselves in the background.' },
];

/** Full "Install the app" panel: detects the device, offers native install where available, and lists steps for every platform. */
export default function InstallSection() {
  const { platform, browser, installed, canPrompt, install } = usePwaInstall();
  const [tab, setTab] = useState<InstallGuide['id']>(guideIdForPlatform(platform));
  const guide = guideFor(tab, browser);
  const nativeHere = canPrompt && tab === guideIdForPlatform(platform);
  const [note, setNote] = useState<'unavailable' | null>(null);

  return (
    <section id="install" className="overflow-hidden rounded-3xl border border-[#E7DFCD] bg-white shadow-sm" aria-labelledby="install-title">
      <div className="relative bg-gradient-to-br from-[#0F1B15] to-[#2A6B2E] p-6 text-white">
        <div className="flex items-center gap-4">
          <img src="/icons/pwa-192.png" alt="" className="h-16 w-16 rounded-2xl shadow-xl" />
          <div>
            <h2 id="install-title" className="text-xl font-black">
              Install the SWMS app
            </h2>
            <p className="text-sm text-white/75">Add it to your phone, tablet or computer. No app store needed.</p>
          </div>
        </div>
        {installed && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Check className="h-3.5 w-3.5" /> The app is installed on this device
          </p>
        )}
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-3">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl bg-[#E4F1EA]/60 p-4">
            <Icon className="h-5 w-5 text-[#095C41]" />
            <p className="mt-2 text-sm font-black text-[#0F1B15]">{title}</p>
            <p className="text-xs text-[#5C6A62]">{text}</p>
          </div>
        ))}
      </div>

      <div className="px-5">
        <div role="tablist" aria-label="Choose your device" className="flex gap-1 overflow-x-auto rounded-2xl bg-[#F6F2E9] p-1">
          {TABS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={
                'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold transition cursor-pointer ' +
                (tab === id ? 'bg-white text-[#0F1B15] shadow-sm' : 'text-[#5C6A62] hover:text-[#0F1B15]')
              }
            >
              <Icon className="h-4 w-4" />
              {guideFor(id, browser).label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5" role="tabpanel">
        <ol className="space-y-3">
          {guide.steps.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm text-[#0F1B15]">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0E7C57] text-xs font-black text-white">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>

        <div className="mt-5">
          {tab === 'apk' && APK_URL ? (
            <a
              href={APK_URL}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0E7C57] px-5 py-3 text-sm font-black text-white hover:bg-[#095C41]"
            >
              <Download className="h-4 w-4" /> Download APK
            </a>
          ) : installed ? (
            <button
              disabled
              className="inline-flex items-center gap-2 rounded-2xl bg-[#E4F1EA] px-5 py-3 text-sm font-black text-[#095C41] cursor-default"
            >
              <Check className="h-4 w-4" /> Already installed
            </button>
          ) : tab === 'ios' ? (
            // Browsers do not allow a script to add an app on iPhone and iPad; the steps above are the only way.
            <p className="text-xs text-[#5C6A62]">Safari has no install button, so follow the steps above.</p>
          ) : (
            <>
              {tab === 'apk' && (
                <p className="mb-3 rounded-2xl bg-[#F6F2E9] p-3 text-sm text-[#5C6A62]">
                  The APK file is not published yet. The button below installs the same app straight from this page.
                </p>
              )}
              <button
                onClick={async () => setNote((await install()) === 'unavailable' ? 'unavailable' : null)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0E7C57] px-5 py-3 text-sm font-black text-white hover:bg-[#095C41] active:scale-[.98] transition cursor-pointer"
              >
                <Download className="h-4 w-4" /> {tab === 'apk' ? 'Install app' : 'Install app on this device'}
              </button>
              {note === 'unavailable' && (
                <p role="status" className="mt-3 text-xs text-[#5C6A62]">
                  {nativeHere || tab === guideIdForPlatform(platform)
                    ? 'This browser did not offer a one-tap install. Open the browser menu (three dots) and choose "Install app" or "Add to Home screen".'
                    : 'Open this page on that device to install it there.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
