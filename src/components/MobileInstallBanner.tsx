import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, Share, PlusSquare, Smartphone, WifiOff, X } from 'lucide-react';
import { Language } from '../types/estate';
import { t } from '../i18n/translations';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface MobileInstallBannerProps {
  lang: Language;
}

export const MobileInstallBanner: React.FC<MobileInstallBannerProps> = ({ lang }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    return sessionStorage.getItem('rubber_app_install_dismissed') === '1';
  });
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const nativePlatform = Capacitor.isNativePlatform();
    const standaloneMatch =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);

    setIsStandalone(nativePlatform || standaloneMatch);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIOS(iosDevice);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('rubber_app_install_dismissed', '1');
  };

  const canShowInstall = !isStandalone && !dismissed && (Boolean(deferredPrompt) || isIOS);

  return (
    <>
      {/* Offline Banner for Field Entry */}
      {!isOnline && (
        <div className="no-print bg-amber-600 text-white px-4 py-1.5 text-xs font-bold flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            {t(
              lang,
              'අන්තර්ජාල සම්බන්ධතාවය නොමැත (Offline මාදිලිය ක්‍රියාත්මකයි)',
              'You are currently offline — local app cache active'
            )}
          </span>
        </div>
      )}

      {/* Install Mobile App Banner (Android Chrome & iPhone Safari) */}
      {canShowInstall && (
        <div className="no-print bg-emerald-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 border-b border-emerald-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {t(lang, 'Phone එකට Mobile App එක දාගන්න', 'Install Mobile App on Phone')}
              </div>
              <div className="text-[11px] text-emerald-200 truncate">
                {t(
                  lang,
                  'Home Screen එකේ සාමාන්‍ය App එකක් ලෙස වේගවත්ව භාවිතා කරන්න',
                  'Add to Home Screen for fullscreen app experience'
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 rounded-xl bg-white text-emerald-950 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t(lang, 'Install', 'Install')}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1.5 rounded-lg text-emerald-300 hover:text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* iPhone / iPad Safari "Add to Home Screen" Step-by-Step Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">
                {t(lang, 'iPhone එකට App එක Install කරන ආකාරය', 'Install on iPhone / iPad')}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-xl hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-stone-50 border border-slate-200">
                <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Share className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    1. {t(lang, 'Safari හි යට ඇති Share බොත්තම ඔබන්න', 'Tap the Share button in Safari')}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-2xl bg-stone-50 border border-slate-200">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <PlusSquare className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    2.{' '}
                    {t(
                      lang,
                      '"Add to Home Screen" තෝරා "Add" ඔබන්න',
                      'Select "Add to Home Screen" and tap Add'
                    )}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-3 rounded-2xl bg-emerald-700 text-white font-extrabold text-sm cursor-pointer"
            >
              {t(lang, 'හරි (Got it)', 'Got it')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
