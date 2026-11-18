import { useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import {
  Archive,
  Bell,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  EyeOff,
  Hash,
  Pin,
  Plus,
  Power,
  Search,
  Settings,
  Sparkles,
  Square,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { noteService } from '../../services/noteService';
import { useNoteStore } from '../../stores/useNoteStore';
import {
  NOTE_COLORS,
  type BackupResult,
  type ChecklistTaskWithNote,
  type NoteColor,
  type Reminder,
  type Tag,
} from '../../types/note';
import { DbStatusBadge } from '../common/DbStatusBadge';
import { UpdateBanner } from '../common/UpdateBanner';
import { NoteEditor } from '../notes/NoteEditor';

type DashboardTab = 'notes' | 'tasks' | 'reminders' | 'settings';
type TaskFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';

const NOTE_TEMPLATES: { label: string; title: string; color: NoteColor; content: string }[] = [
  {
    label: 'Daily Goals',
    title: 'Daily Goals',
    color: 'yellow',
    content: '# Top Priorities\n- Focus on key milestone\n- Review open tasks\n\n# Notes\n',
  },
  {
    label: 'Bug Tracker',
    title: 'Bug Tracker',
    color: 'pink',
    content: '## Issue\n- Steps to reproduce:\n- Expected:\n- Actual:\n',
  },
  {
    label: 'Meeting Notes',
    title: 'Meeting Notes',
    color: 'blue',
    content: '## Agenda\n- \n\n## Action Items\n- ',
  },
];

export function Dashboard() {
  const {
    notes,
    selectedNoteId,
    filter,
    loading,
    error,
    dbHealth,
    checkHealth,
    fetchNotes,
    setFilter,
    selectNote,
    createNote,
  } = useNoteStore();

  const [activeTab, setActiveTab] = useState<DashboardTab>('notes');
  const [tags, setTags] = useState<Tag[]>([]);
  const [tasks, setTasks] = useState<ChecklistTaskWithNote[]>([]);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [autostart, setAutostart] = useState(false);
  const [backupResult, setBackupResult] = useState<BackupResult | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadExtras = async () => {
    try {
      const [tList, taskList, remList, auto] = await Promise.all([
        noteService.listTags(),
        noteService.listAllTasks(),
        noteService.listReminders(),
        noteService.getAutostartEnabled(),
      ]);
      setTags(tList);
      setTasks(taskList);
      setReminders(remList);
      setAutostart(auto);
    } catch {
      // ignore in browser preview
    }
  };

  useEffect(() => {
    void checkHealth();
    void fetchNotes();
    void loadExtras();

    let unlisten: (() => void) | undefined;
    void listen('notes-changed', () => {
      void fetchNotes();
      void loadExtras();
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, [checkHealth, fetchNotes]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setActiveTab('notes');
        void createNote();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setActiveTab('notes');
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createNote]);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? null;

  const now = new Date();
  const todayStr = now.toDateString();

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'completed') return t.isCompleted;
    if (t.isCompleted && taskFilter !== 'all') return false;
    if (taskFilter === 'all') return true;
    if (!t.dueAt) return false;
    const due = new Date(t.dueAt);
    if (taskFilter === 'overdue') return due < now && due.toDateString() !== todayStr;
    if (taskFilter === 'today') return due.toDateString() === todayStr;
    if (taskFilter === 'upcoming') return due > now && due.toDateString() !== todayStr;
    return true;
  });

  const handleToggleTask = async (t: ChecklistTaskWithNote) => {
    await noteService.updateChecklistItem({ id: t.id, isCompleted: !t.isCompleted });
    void loadExtras();
  };

  const handleExportBackup = async () => {
    setBackupError(null);
    try {
      const res = await noteService.exportBackupJson();
      setBackupResult(res);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleToggleAutostart = async () => {
    const next = await noteService.setAutostartEnabled(!autostart);
    setAutostart(next);
  };

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <UpdateBanner />
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-slate-900/70 px-6 py-3.5">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
              <StickyNote className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">DeskNotes</h1>
              <p className="text-[11px] text-slate-400">Your thoughts. Your goals. Your dreams.</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
            {(
              [
                { id: 'notes', label: 'Notes', icon: StickyNote },
                { id: 'tasks', label: 'Daily Tasks', icon: CheckSquare },
                { id: 'reminders', label: 'Reminders', icon: Bell },
                { id: 'settings', label: 'Backup & Setup', icon: Settings },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <DbStatusBadge status={dbHealth} onRefresh={() => void checkHealth()} />
          <button
            type="button"
            onClick={() => void noteService.showAllWindows()}
            title="Show all sticky notes on desktop"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Eye className="h-3.5 w-3.5" />
            Show All
          </button>
          <button
            type="button"
            onClick={() => void noteService.hideAllWindows()}
            title="Hide all floating sticky notes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <EyeOff className="h-3.5 w-3.5" />
            Hide All
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('notes');
              void createNote();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300"
          >
            <Plus className="h-4 w-4" />
            New Note
          </button>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === 'notes' && (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <aside className="flex w-full flex-col border-b border-slate-800 bg-slate-900/40 md:w-80 md:border-b-0 md:border-r lg:w-96">
            <div className="space-y-3 border-b border-slate-800 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={filter.search ?? ''}
                  onChange={(e) => setFilter({ search: e.target.value })}
                  placeholder="Search notes… (Ctrl+F)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilter({ color: '', trashedOnly: false })}
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      !filter.color && !filter.trashedOnly
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    All
                  </button>
                  {(Object.keys(NOTE_COLORS) as NoteColor[]).map((colorKey) => (
                    <button
                      key={colorKey}
                      type="button"
                      aria-label={`Filter by ${NOTE_COLORS[colorKey].label}`}
                      onClick={() =>
                        setFilter({ color: filter.color === colorKey ? '' : colorKey })
                      }
                      className={`h-3.5 w-3.5 rounded-full ${NOTE_COLORS[colorKey].swatch} ${
                        filter.color === colorKey
                          ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFilter({
                        includeArchived: !filter.includeArchived,
                        trashedOnly: false,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition ${
                      filter.includeArchived && !filter.trashedOnly
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archived
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter({ trashedOnly: !filter.trashedOnly })}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition ${
                      filter.trashedOnly
                        ? 'bg-rose-900/60 text-rose-200'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Trash
                  </button>
                </div>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {tags.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setFilter({ tagId: filter.tagId === t.id ? undefined : t.id })
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] transition ${
                        filter.tagId === t.id
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Hash className="h-2.5 w-2.5" />
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                  {error}
                </div>
              )}

              {loading && notes.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">Loading notes…</div>
              ) : notes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
                  <p className="text-sm font-medium text-slate-300">No notes found</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5">Ctrl+N</kbd> or click New Note.
                  </p>
                </div>
              ) : (
                notes.map((note) => {
                  const theme = NOTE_COLORS[note.color] ?? NOTE_COLORS.yellow;
                  const active = note.id === selectedNoteId;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => selectNote(note.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        theme.cardBg
                      } ${
                        active
                          ? 'border-amber-400 ring-1 ring-amber-400/50'
                          : `${theme.cardBorder} hover:border-slate-500`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-white">
                          {note.title || 'Untitled Note'}
                        </span>
                        {note.isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-sky-300" />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-300/80">
                        {note.content || 'Empty note…'}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <main className="flex-1 overflow-y-auto p-6">
            {selectedNote ? (
              <NoteEditor note={selectedNote} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 p-10 text-center">
                <StickyNote className="mb-3 h-10 w-10 text-slate-600" />
                <h2 className="text-base font-semibold text-slate-300">Select or create a note</h2>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Start from scratch or pick a quick template below:
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {NOTE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() =>
                        void createNote({
                          title: tpl.title,
                          color: tpl.color,
                          content: tpl.content,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {activeTab === 'tasks' && (
        <main className="mx-auto w-full max-w-4xl flex-1 overflow-y-auto p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Daily Planner & Tasks</h2>
              <p className="text-xs text-slate-400">All checklist tasks across your active notes</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'today', 'upcoming', 'overdue', 'completed'] as TaskFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTaskFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                    taskFilter === f
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
              No tasks in this view. Add checklist items inside any note!
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleTask(t)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {t.isCompleted ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0">
                      <p className={`truncate text-sm ${t.isCompleted ? 'line-through text-slate-500' : 'text-white'}`}>
                        {t.label}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        From: {t.noteTitle} • Priority: {t.priority}
                        {t.dueAt ? ` • Due: ${new Date(t.dueAt).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      selectNote(t.noteId);
                      setActiveTab('notes');
                    }}
                    className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    Open Note
                  </button>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {activeTab === 'reminders' && (
        <main className="mx-auto w-full max-w-4xl flex-1 overflow-y-auto p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-white">Reminders</h2>
            <p className="text-xs text-slate-400">
              Ubuntu desktop notifications trigger automatically when reminders are due
            </p>
          </div>

          {reminders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
              No reminders yet. Open any note and click the Bell icon to schedule one!
            </div>
          ) : (
            <div className="space-y-2.5">
              {reminders.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                >
                  <div className="flex items-center gap-3">
                    <CalendarClock
                      className={`h-5 w-5 ${r.isCompleted ? 'text-emerald-400' : 'text-amber-300'}`}
                    />
                    <div>
                      <p className={`text-sm font-semibold ${r.isCompleted ? 'line-through text-slate-500' : 'text-white'}`}>
                        {r.noteTitle}
                      </p>
                      <p className="text-xs text-slate-400">
                        Due: {new Date(r.snoozedUntilUtc ?? r.remindAtUtc).toLocaleString()}
                        {r.repeatRule ? ` • Repeats: ${r.repeatRule}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!r.isCompleted && (
                      <>
                        <button
                          type="button"
                          onClick={() => void noteService.snoozeReminder(r.id, 10).then(() => loadExtras())}
                          className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                        >
                          Snooze 10m
                        </button>
                        <button
                          type="button"
                          onClick={() => void noteService.snoozeReminder(r.id, 60).then(() => loadExtras())}
                          className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                        >
                          1h
                        </button>
                        <button
                          type="button"
                          onClick={() => void noteService.completeReminder(r.id).then(() => loadExtras())}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/30"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Done
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void noteService.deleteReminder(r.id).then(() => loadExtras())}
                      className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-950/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {activeTab === 'settings' && (
        <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 overflow-y-auto p-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="text-base font-bold text-white">Quick Note Templates</h2>
            <p className="mt-1 text-xs text-slate-400">
              Create a new floating sticky note pre-filled with a structured layout
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {NOTE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() =>
                    void createNote({
                      title: tpl.title,
                      color: tpl.color,
                      content: tpl.content,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-amber-400"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white">Ubuntu Login Autostart</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Automatically launch DeskNotes and restore your pinned sticky notes on login
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleAutostart()}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  autostart
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Power className="h-4 w-4" />
                {autostart ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white">Local JSON Backup</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Export all notes, checklists, tags, and reminders to a private user backup file (`0600`)
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleExportBackup()}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <Download className="h-4 w-4" />
                Export Backup
              </button>
            </div>

            {backupResult && (
              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-3 text-xs text-emerald-200">
                Backed up {backupResult.noteCount} notes to:{' '}
                <code className="font-mono text-emerald-100">{backupResult.path}</code>
              </div>
            )}
            {backupError && (
              <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
                {backupError}
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
