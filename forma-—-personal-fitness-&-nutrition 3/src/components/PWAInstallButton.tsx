import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return variant === 'full' ? (
      <p className="text-xs text-[#2E6F5E] dark:text-[#4BA38B] font-medium">
        Installed as a standalone home screen app.
      </p>
    ) : null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2E6F5E] px-4 py-2 text-xs font-medium text-white hover:bg-[#24594B] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  // Show iOS Add to Home Screen guide button (on iOS Safari or full settings panel)
  if (isIOS || variant === 'full') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-3.5 py-2 text-xs font-medium text-[#18191B] dark:text-[#F3F4F6] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Share className="w-3.5 h-3.5" />
          Add to iPhone Home Screen
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="text-base font-semibold">
                  Install Forma on iPhone
                </h3>
                <button
                  type="button"
                  aria-label="Close install guide"
                  onClick={() => setShowGuide(false)}
                  className="p-2 -m-2 rounded-lg text-[#6B7280] hover:text-[#18191B] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#4B5563] dark:text-[#D1D5DB] list-decimal list-inside">
                <li>Open this page in <strong>Safari</strong> on your iPhone.</li>
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s bottom toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> — Forma opens full-screen and works offline.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#2E6F5E] py-2.5 text-sm font-medium text-white hover:bg-[#24594B] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
