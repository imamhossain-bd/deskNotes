import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Hash,
  Layers,
  Pin,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { noteService } from '../../services/noteService';
import { NOTE_COLORS, type Note, type NoteColor, type SaveStatus, type Tag } from '../../types/note';
import { useNoteStore } from '../../stores/useNoteStore';
import { handleListEnter } from '../../utils/listContinuation';
import { NoteChecklist } from '../checklist/NoteChecklist';
import { MarkdownPreview } from './MarkdownPreview';

interface NoteEditorProps {
  note: Note;
}

const SAVE_BADGE: Record<SaveStatus, { text: string; cls: string }> = {
  idle: { text: 'Ready', cls: 'text-slate-400' },
  saving: { text: 'Saving…', cls: 'text-amber-300' },
  saved: { text: 'Saved', cls: 'text-emerald-300' },
  error: { text: 'Save Error', cls: 'text-rose-400' },
};

export function NoteEditor({ note }: NoteEditorProps) {
  const { updateNote, deleteNote, fetchNotes, saveStatus, setSaveStatus } = useNoteStore();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [previewMode, setPreviewMode] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminderDate, setReminderDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [reminderTime, setReminderTime] = useState(() => {
    const d = new Date(Date.now() + 15 * 60 * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [repeatRule, setRepeatRule] = useState('');
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  const debounceRef = useRef<number | null>(null);
  const latestRef = useRef({ id: note.id, title: note.title, content: note.content });

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
    latestRef.current = { id: note.id, title: note.title, content: note.content };
    setSaveStatus('idle');
    setReminderNotice(null);

    void noteService
      .listNoteTags(note.id)
      .then(setTags)
      .catch(() => setTags([]));

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, [note.id, setSaveStatus]);

  const scheduleAutoSave = (nextTitle: string, nextContent: string) => {
    latestRef.current = { id: note.id, title: nextTitle, content: nextContent };
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    setSaveStatus('saving');
    debounceRef.current = window.setTimeout(() => {
      void updateNote({
        id: latestRef.current.id,
        title: latestRef.current.title,
        content: latestRef.current.content,
      });
    }, 650);
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tagInput.trim().replace(/^#/, '');
    if (!clean) return;
    setTagInput('');
    const tag = await noteService.addTagToNote(note.id, clean);
    setTags((prev) => (prev.some((t) => t.id === tag.id) ? prev : [...prev, tag]));
  };

  const handleRemoveTag = async (tagId: string) => {
    await noteService.removeTagFromNote(note.id, tagId);
    setTags((prev) => prev.filter((t) => t.id !== tagId));
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderDate || !reminderTime) return;
    const utcIso = new Date(`${reminderDate}T${reminderTime}:00`).toISOString();
    await noteService.createReminder(note.id, utcIso, repeatRule || null);
    setShowReminderForm(false);
    setRepeatRule('');
    setReminderNotice(
      `Reminder set for ${new Date(`${reminderDate}T${reminderTime}:00`).toLocaleString()}`
    );
  };

  const applyQuickReminder = (minutesFromNow: number | 'tomorrow9') => {
    let target: Date;
    if (minutesFromNow === 'tomorrow9') {
      target = new Date();
      target.setDate(target.getDate() + 1);
      target.setHours(9, 0, 0, 0);
    } else {
      target = new Date(Date.now() + minutesFromNow * 60 * 1000);
    }
    setReminderDate(
      `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`
    );
    setReminderTime(
      `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`
    );
  };

  const theme = NOTE_COLORS[note.color] ?? NOTE_COLORS.yellow;
  const badge = SAVE_BADGE[saveStatus];

  return (
    <section
      className={`flex h-full flex-col rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-xl`}
    >
      {/* Top Action Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          {(Object.keys(NOTE_COLORS) as NoteColor[]).map((colorKey) => (
            <button
              key={colorKey}
              type="button"
              aria-label={`Set color ${NOTE_COLORS[colorKey].label}`}
              onClick={() => void updateNote({ id: note.id, color: colorKey })}
              className={`h-4 w-4 rounded-full ${NOTE_COLORS[colorKey].swatch} transition ${
                note.color === colorKey
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950'
                  : 'opacity-70 hover:opacity-100'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`mr-1 text-xs font-medium ${badge.cls}`}>{badge.text}</span>

          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            title={previewMode ? 'Edit Markdown' : 'Markdown Preview'}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition ${
              previewMode
                ? 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {previewMode ? <Edit3 className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {previewMode ? 'Edit' : 'Preview'}
          </button>

          <button
            type="button"
            onClick={() => setShowReminderForm((v) => !v)}
            title="Set reminder"
            className="rounded-lg border border-slate-700 bg-slate-900/60 p-1.5 text-slate-300 transition hover:bg-slate-800"
          >
            <Bell className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              void noteService.duplicate(note.id, false).then(() => fetchNotes());
            }}
            title="Duplicate note"
            className="rounded-lg border border-slate-700 bg-slate-900/60 p-1.5 text-slate-300 transition hover:bg-slate-800"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void noteService.openWindow(note.id)}
            title="Open as floating desktop sticky note"
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-200 transition hover:bg-amber-500/30"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Float
          </button>

          <button
            type="button"
            onClick={() =>
              void updateNote({
                id: note.id,
                windowMode: note.windowMode === 'always_on_top' ? 'desktop' : 'always_on_top',
              })
            }
            title="Toggle Desktop / Always on Top mode"
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition ${
              note.windowMode === 'always_on_top'
                ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {note.windowMode === 'always_on_top' ? 'Pinned Top' : 'Desktop'}
          </button>

          <button
            type="button"
            onClick={() => void updateNote({ id: note.id, isPinned: !note.isPinned })}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
            className={`rounded-lg border p-1.5 transition ${
              note.isPinned
                ? 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void updateNote({ id: note.id, isArchived: !note.isArchived })}
            title={note.isArchived ? 'Unarchive note' : 'Archive note'}
            className="rounded-lg border border-slate-700 bg-slate-900/60 p-1.5 text-slate-300 transition hover:bg-slate-800"
          >
            <Archive className="h-3.5 w-3.5" />
          </button>

          {note.isTrashed ? (
            <>
              <button
                type="button"
                onClick={() => void updateNote({ id: note.id, isTrashed: false }).then(() => fetchNotes())}
                title="Restore from Trash"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-2 py-1 text-xs text-emerald-300 hover:bg-emerald-900/60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete this note permanently? This cannot be undone.')) {
                    void deleteNote(note.id);
                  }
                }}
                title="Delete permanently"
                className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-1.5 text-rose-300 transition hover:bg-rose-900/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() =>
                void updateNote({ id: note.id, isTrashed: true, isVisible: false }).then(() =>
                  fetchNotes()
                )
              }
              title="Move to Trash"
              className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-1.5 text-rose-300 transition hover:bg-rose-900/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Reminder Quick-Add Form */}
      {showReminderForm && (
        <form
          onSubmit={(e) => void handleAddReminder(e)}
          className="mb-3 space-y-2.5 rounded-xl border border-slate-700/80 bg-slate-950/70 p-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-medium text-amber-300">
              <Bell className="h-3.5 w-3.5" />
              <span>Schedule Reminder</span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => applyQuickReminder(15)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-amber-400 hover:text-white"
              >
                +15m
              </button>
              <button
                type="button"
                onClick={() => applyQuickReminder(60)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-amber-400 hover:text-white"
              >
                +1h
              </button>
              <button
                type="button"
                onClick={() => applyQuickReminder('tomorrow9')}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-amber-400 hover:text-white"
              >
                Tomorrow 9 AM
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              required
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 [color-scheme:dark] focus:border-amber-400 focus:outline-none"
            />
            <input
              type="time"
              required
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 [color-scheme:dark] focus:border-amber-400 focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-1">
              {[
                { val: '', label: 'Once' },
                { val: 'daily', label: 'Daily' },
                { val: 'weekly', label: 'Weekly' },
                { val: 'monthly', label: 'Monthly' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setRepeatRule(opt.val)}
                  className={`rounded-md border px-2 py-1 text-[11px] transition ${
                    repeatRule === opt.val
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="ml-auto rounded-lg bg-amber-400 px-3.5 py-1.5 font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Set Reminder
            </button>
          </div>
        </form>
      )}

      {reminderNotice && (
        <div className="mb-3 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3 py-1.5 text-xs text-emerald-300">
          {reminderNotice}
        </div>
      )}

      {/* Tags Row */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {tags.map((t) => (
          <span
            key={t.id}
            className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/80 px-2.5 py-0.5 text-[11px] text-slate-200"
          >
            <Hash className="h-3 w-3 text-amber-300" />
            {t.name}
            <button
              type="button"
              onClick={() => void handleRemoveTag(t.id)}
              className="ml-0.5 text-slate-400 hover:text-rose-300"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <form onSubmit={(e) => void handleAddTag(e)} className="inline-flex items-center">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="+ tag"
            className="w-20 rounded-full border border-dashed border-slate-700 bg-transparent px-2.5 py-0.5 text-[11px] text-slate-300 placeholder-slate-500 focus:w-28 focus:border-amber-400 focus:outline-none"
          />
        </form>
      </div>

      {/* Title & Body / Markdown Preview */}
      <input
        type="text"
        value={title}
        maxLength={200}
        onChange={(e) => {
          const val = e.target.value;
          setTitle(val);
          scheduleAutoSave(val, content);
        }}
        placeholder="Note title…"
        className="mb-3 w-full bg-transparent text-xl font-semibold text-white placeholder-slate-500 focus:outline-none"
      />

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {previewMode ? (
          <div className="min-h-[180px] rounded-xl border border-slate-800/70 bg-slate-950/30 p-3">
            <MarkdownPreview content={content} />
          </div>
        ) : (
          <textarea
            value={content}
            onKeyDown={(e) => {
              const el = e.currentTarget;
              handleListEnter(e, content, (nextVal, cursorPos) => {
                setContent(nextVal);
                scheduleAutoSave(title, nextVal);
                requestAnimationFrame(() => {
                  el.selectionStart = cursorPos;
                  el.selectionEnd = cursorPos;
                });
              });
            }}
            onChange={(e) => {
              const val = e.target.value;
              setContent(val);
              scheduleAutoSave(title, val);
            }}
            placeholder="Write your thoughts, Markdown (# heading, **bold**, - bullets), or links…"
            className="min-h-[180px] w-full resize-none bg-transparent text-sm leading-relaxed text-slate-200 placeholder-slate-500 focus:outline-none"
          />
        )}

        {/* Interactive Checklist Section */}
        <div className="border-t border-slate-800/70 pt-3">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Checklist Tasks
          </h3>
          <NoteChecklist noteId={note.id} />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-slate-800/60 pt-2 text-[11px] text-slate-400">
        <span>
          Opacity: {note.opacity ?? 100}% • Font: {note.fontSize ?? 13}px
        </span>
        <span>Updated: {new Date(note.updatedAt).toLocaleString()}</span>
      </div>
    </section>
  );
}
