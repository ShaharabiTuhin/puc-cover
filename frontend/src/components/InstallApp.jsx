import { useEffect, useState } from 'react';

// "Install app" button: appears when the browser offers PWA installation
// (Android/Chrome). On iPhone there is no install prompt, so we show a
// short hint instead. Hidden when already running as an installed app.
export default function InstallApp() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (isStandalone) return null;
  if (!promptEvent && !isIos) return null;

  const install = async () => {
    if (promptEvent) {
      promptEvent.prompt();
      await promptEvent.userChoice;
      setPromptEvent(null);
    } else {
      setShowIosHint((s) => !s);
    }
  };

  return (
    <span className="relative">
      <button
        type="button"
        onClick={install}
        className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-ustc-green hover:text-ustc-deep"
      >
        Install app
      </button>
      {showIosHint && (
        <span className="absolute right-0 z-50 mt-2 block w-56 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 shadow-lg">
          On iPhone: tap the <strong>Share</strong> button in Safari, then{' '}
          <strong>Add to Home Screen</strong>.
        </span>
      )}
    </span>
  );
}
