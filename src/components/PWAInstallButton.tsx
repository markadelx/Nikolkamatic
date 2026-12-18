import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl bg-[#1c1a17]/6 px-3 text-xs font-semibold text-[#1c1a17] transition hover:bg-[#1c1a17]/12 active:scale-95 whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Add to Home Screen on iPad"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl bg-[#1c1a17]/6 px-3 text-xs font-semibold text-[#1c1a17] transition hover:bg-[#1c1a17]/12 active:scale-95 whitespace-nowrap"
        >
          <Share className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="modal-safe fixed inset-0 z-50 flex items-center justify-center bg-[#1c1a17]/40 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="glass-panel animate-spring-pop w-full max-w-sm rounded-3xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold text-[#1c1a17]">
                  Install Nikolkamatic
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5b564e] hover:bg-black/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[#4b463f]">
                Add this studio to your iPad or iPhone Home Screen for fullscreen coloring and
                offline access.
              </p>
              <ol className="mt-4 space-y-2 rounded-2xl bg-black/[0.04] p-4 text-xs font-medium text-[#1c1a17]">
                <li>1. Tap the Share button in Safari.</li>
                <li>2. Scroll down and tap Add to Home Screen.</li>
                <li>3. Tap Add to launch Nikolkamatic as an app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 h-11 w-full rounded-2xl bg-[#1c1a17] text-sm font-semibold text-white transition active:scale-[0.98]"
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

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="glass-panel fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-50 rounded-2xl px-3.5 py-2 text-xs font-semibold text-[#9a4b00] ring-1 ring-amber-500/30">
      Offline — working from local cache
    </div>
  );
};
