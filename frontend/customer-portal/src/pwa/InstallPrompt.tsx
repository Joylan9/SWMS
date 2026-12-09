import { useEffect, useState } from 'react';
import { Download, Share, X, PlusSquare } from 'lucide-react';
import { dismissInstallPrompt, usePwaInstall, wasRecentlyDismissed } from './install';

/** Bottom sheet on phones, floating card on larger screens. Appears a few seconds after load. */
export default function InstallPrompt({
  onOpenGuide,
  hidden = false,
  bottomNav = true,
}: {
  onOpenGuide?: () => void;
  /** Hide while the Install section itself is on screen. */
  hidden?: boolean;
  /** Lift the popup above a mobile bottom navigation bar. */
  bottomNav?: boolean;
}) {
  const { installed, canPrompt, manualInstall, platform, install } = usePwaInstall();
  const [visible, setVisible] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const eligible = !installed && (canPrompt || manualInstall) && !wasRecentlyDismissed();

  useEffect(() => {
    if (!eligible) {
      setVisible(false);
      return;
    }
    const t = window.setTimeout(() => setVisible(true), 4000);
    return () => window.clearTimeout(t);
  }, [eligible]);

  if (!eligible || !visible || hidden) return null;

  const close = () => {
    dismissInstallPrompt();
    setVisible(false);
  };

  const onInstall = async () => {
    if (canPrompt) {
      const result = await install();
      if (result !== 'unavailable') setVisible(false);
    } else {
      setShowIosSteps(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Install the SWMS app"
      className={
        'swms-install-in fixed inset-x-0 z-[70] p-3 sm:inset-x-auto sm:right-5 sm:w-[24rem] sm:p-0 ' +
        (bottomNav
          ? 'bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-5'
          : 'bottom-[env(safe-area-inset-bottom)] sm:bottom-5')
      }
    >
      <div className="relative overflow-hidden rounded-3xl bg-[#0F1B15] text-white shadow-2xl ring-1 ring-white/10">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#0E7C57]/40 blur-3xl" />
        <button
          onClick={close}
          aria-label="Not now"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative flex items-start gap-4 p-5">
          <img src="/icons/pwa-192.png" alt="" className="h-14 w-14 shrink-0 rounded-2xl shadow-lg" />
          <div className="min-w-0 pr-6">
            <h3 className="text-base font-black leading-tight">Get the SWMS app</h3>
            <p className="mt-1 text-sm text-white/70">One tap from your home screen. Works offline and updates itself.</p>
          </div>
        </div>

        {showIosSteps ? (
          <ol className="relative space-y-3 px-5 pb-5 text-sm text-white/90">
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10">
                <Share className="h-4 w-4" />
              </span>
              Tap the Share button in your browser toolbar
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10">
                <PlusSquare className="h-4 w-4" />
              </span>
              Choose "Add to Home Screen", then tap Add
            </li>
          </ol>
        ) : (
          <div className="relative flex gap-2 px-5 pb-5">
            <button
              onClick={onInstall}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#0E7C57] px-4 py-3 text-sm font-black hover:bg-[#17936A] active:scale-[.98] transition cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {platform === 'ios' || !canPrompt ? 'Show me how' : 'Install app'}
            </button>
            {onOpenGuide && (
              <button
                onClick={() => {
                  onOpenGuide();
                  setVisible(false);
                }}
                className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-bold hover:bg-white/20 cursor-pointer"
              >
                All devices
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
