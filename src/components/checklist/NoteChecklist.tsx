import { useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { Calendar, CheckCircle2, Circle, Flag, Plus, Trash2 } from 'lucide-react';
import { noteService } from '../../services/noteService';
import type { ChecklistItem, TaskPriority } from '../../types/note';

interface NoteChecklistProps {
  noteId: string;
  compact?: boolean;
  darkText?: boolean;
}

const PRIORITIES: { value: TaskPriority; label: string; activeCls: string; badgeCls: string }[] = [
  {
    value: 'low',
    label: 'Low',
    activeCls: 'bg-slate-600 text-white border-slate-500',
    badgeCls: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  },
  {
    value: 'medium',
    label: 'Medium',
    activeCls: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  {
    value: 'high',
    label: 'High',
    activeCls: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  {
    value: 'urgent',
    label: 'Urgent',
    activeCls: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    badgeCls: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
];

const PRIORITY_MAP = Object.fromEntries(PRIORITIES.map((p) => [p.value, p])) as Record<
  TaskPriority,
  (typeof PRIORITIES)[number]
>;

export function NoteChecklist({ noteId, compact = false, darkText = false }: NoteChecklistProps) {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');

  const load = async () => {
    try {
      const data = await noteService.listChecklist(noteId);
      setItems(data);
    } catch {
      // ignore in browser preview
    }
  };

  useEffect(() => {
    void load();

    let unlisten: (() => void) | undefined;
    if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
      void listen('notes-changed', () => {
        void load();
      }).then((fn) => {
        unlisten = fn;
      });
    }

    return () => {
      if (unlisten) unlisten();
    };
  }, [noteId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label) return;
    setNewLabel('');
    const dueAt = dueDate ? new Date(`${dueDate}T18:00:00`).toISOString() : null;
    const created = await noteService.addChecklistItem(noteId, label, priority, dueAt);
    setItems((prev) => [...prev, created]);
    setDueDate('');
  };

  const handleToggle = async (item: ChecklistItem) => {
    const updated = await noteService.updateChecklistItem({
      id: item.id,
      isCompleted: !item.isCompleted,
    });
    setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
  };

  const handleDelete = async (id: string) => {
    await noteService.deleteChecklistItem(id);
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const completedCount = items.filter((i) => i.isCompleted).length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="space-y-3">
      {/* Progress bar when tasks exist */}
      {items.length > 0 && !compact && (
        <div className="flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            {completedCount}/{items.length} done
          </span>
        </div>
      )}

      {/* Task Composer */}
      {compact ? (
        <form onSubmit={(e) => void handleAdd(e)} className="flex items-center gap-1.5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Add checklist task…"
            className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1 text-xs focus:outline-none ${
              darkText
                ? 'border-black/15 bg-white/50 text-slate-900 placeholder-slate-600'
                : 'border-slate-700 bg-slate-900/70 text-slate-100 placeholder-slate-500'
            }`}
          />
          <button
            type="submit"
            aria-label="Add task"
            className={`inline-flex items-center justify-center rounded-lg p-1.5 transition ${
              darkText
                ? 'bg-black/15 text-slate-900 hover:bg-black/25'
                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="rounded-xl border border-slate-700/70 bg-slate-950/60 p-2.5 shadow-inner transition focus-within:border-amber-400/60"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Add a checklist task…"
              className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-amber-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
            <div className="flex flex-wrap items-center gap-1">
              <Flag className="mr-1 h-3 w-3 text-slate-500" />
              {PRIORITIES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPriority(p.value)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                    priority === p.value
                      ? p.activeCls
                      : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 focus-within:border-amber-400/50">
              <Calendar className="h-3 w-3 text-slate-400" />
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="bg-transparent text-[11px] text-slate-200 [color-scheme:dark] focus:outline-none"
              />
            </label>
          </div>
        </form>
      )}

      {/* Checklist Items */}
      {items.length > 0 && (
        <ul className={compact ? 'space-y-1' : 'space-y-1.5'}>
          {items.map((item) => {
            const pInfo = PRIORITY_MAP[item.priority] ?? PRIORITY_MAP.medium;
            return (
              <li
                key={item.id}
                className={`group flex items-center justify-between gap-2 transition ${
                  compact
                    ? `rounded-lg px-2 py-1 text-xs ${
                        darkText ? 'hover:bg-black/10' : 'hover:bg-slate-800/60'
                      }`
                    : 'rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2 text-xs hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleToggle(item)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  {item.isCompleted ? (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        darkText ? 'text-emerald-700' : 'text-emerald-400'
                      }`}
                    />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 opacity-60" />
                  )}
                  <span className={`truncate ${item.isCompleted ? 'line-through opacity-50' : ''}`}>
                    {item.label}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  {!compact && (
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${pInfo.badgeCls}`}
                    >
                      {pInfo.label}
                    </span>
                  )}
                  {item.dueAt && !compact && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300">
                      <Calendar className="h-2.5 w-2.5 text-slate-400" />
                      {new Date(item.dueAt).toLocaleDateString()}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    aria-label="Delete task"
                    className="rounded p-1 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
