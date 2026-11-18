import { useEffect, useState } from 'react';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { DownloadCloud, RefreshCw, Sparkles, X } from 'lucide-react';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function UpdateBanner() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [installing, setInstalling] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    void check()
      .then((res) => {
        if (res?.available) {
          setUpdate(res);
        }
      })
      .catch(() => {
        // Offline or GitHub release endpoint not configured yet
      });
  }, []);

  if (!update || dismissed) return null;

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await update.downloadAndInstall();
      await relaunch();
    } catch {
      setInstalling(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/15 px-6 py-2 text-xs text-amber-100">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-amber-300" />
        <span>
          <strong>DeskNotes v{update.version}</strong> is available!
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={installing}
          onClick={() => void handleInstall()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1 font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
        >
          {installing ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              Updating…
            </>
          ) : (
            <>
              <DownloadCloud className="h-3.5 w-3.5" />
              Update & Restart (1-Click)
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update"
          className="rounded p-1 text-amber-200/70 hover:bg-amber-500/20 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

