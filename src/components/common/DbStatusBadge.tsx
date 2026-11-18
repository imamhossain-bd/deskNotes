import { Database, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import type { DbHealthStatus } from '../../types/note';

interface DbStatusBadgeProps {
  status: DbHealthStatus | null;
  onRefresh: () => void;
}

export function DbStatusBadge({ status, onRefresh }: DbStatusBadgeProps) {
  if (!status) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
        <Database className="h-3.5 w-3.5 animate-pulse text-slate-400" />
        <span>Checking MySQL…</span>
      </div>
    );
  }

  const healthy = status.connected && status.migrationsApplied;

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={status.message}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
        healthy
          ? 'border-emerald-500/30 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-950/70'
          : 'border-amber-500/30 bg-amber-950/40 text-amber-300 hover:bg-amber-950/70'
      }`}
    >
      {healthy ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5" />
      )}
      <span>{healthy ? 'Local DB Ready' : 'DB Offline'}</span>
      <RefreshCw className="h-3 w-3 opacity-70" />
    </button>
  );
}

