import { useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import {
  GripHorizontal,
  Layers,
  ListChecks,
  Palette,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { noteService } from '../../services/noteService';
import { NOTE_COLORS, type Note, type NoteColor, type SaveStatus } from '../../types/note';
import { handleListEnter } from '../../utils/listContinuation';
import { NoteChecklist } from '../checklist/NoteChecklist';

interface StickyNoteWindowProps {
  noteId: string;
}

export function StickyNoteWindow({ noteId }: StickyNoteWindowProps) {
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [showChecklist, setShowChecklist] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);
  const isEditingRef = useRef(false);
  const isFocusedRef = useRef(false);

  const loadNote = async () => {
    try {
      const [data, checklistItems] = await Promise.all([
        noteService.get(noteId),
        noteService.listChecklist(noteId).catch(() => []),
      ]);
      setNote(data);
      if (checklistItems.length > 0) {
        setShowChecklist(true);
      }
      if (!isEditingRef.current && !isFocusedRef.current) {
        setTitle(data.title);
        setContent(data.content);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    void loadNote();

    let unlisten: (() => void) | undefined;
    void listen('notes-changed', () => {
      void loadNote();
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      if (unlisten) unlisten();
    };
  }, [noteId]);

  const scheduleSave = (nextTitle: string, nextContent: string) => {
    isEditingRef.current = true;
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    setSaveStatus('saving');
    debounceRef.current = window.setTimeout(async () => {
      try {
        const updated = await noteService.update({
          id: noteId,
          title: nextTitle,
          content: nextContent,
        });
        setNote(updated);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      } finally {
        isEditingRef.current = false;
      }
    }, 600);
  };

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-900 p-4 text-center text-rose-300">
        <p className="text-xs">{error}</p>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="flex h-screen items-center justify-center bg-amber-200 text-xs text-slate-700">
        Loading note…
      </div>
    );
  }

  const theme = NOTE_COLORS[note.color] ?? NOTE_COLORS.yellow;
  const isDarkNote = note.color === 'slate';

  return (
    <div
      style={{ opacity: Math.max(0.55, (note.opacity ?? 100) / 100) }}
      className={`flex h-screen flex-col ${theme.stickyBg} ${theme.stickyText} select-none`}
    >
      {/* Dedicated drag bar */}
      <header
        data-tauri-drag-region
        className={`flex items-center justify-between gap-2 border-b px-2.5 py-1.5 ${theme.stickyHeader} cursor-grab active:cursor-grabbing`}
      >
        <div data-tauri-drag-region className="flex min-w-0 flex-1 items-center gap-1.5">
          <GripHorizontal className={`pointer-events-none h-4 w-4 shrink-0 ${theme.stickyMuted}`} />
          <button
            type="button"
            onClick={() => setShowAppearance((v) => !v)}
            title="Change color, opacity & font size"
            className={`h-3 w-3 shrink-0 rounded-full ${theme.swatch} border border-black/30 transition hover:scale-110`}
          />
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setShowChecklist((v) => !v)}
            title="Toggle checklist"
            className={`rounded p-1 transition ${
              showChecklist ? 'bg-black/20' : 'opacity-75 hover:bg-black/10 hover:opacity-100'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowAppearance((v) => !v)}
            title="Colors, Opacity & Font Size"
            className={`rounded p-1 transition ${
              showAppearance ? 'bg-black/20' : 'opacity-75 hover:bg-black/10 hover:opacity-100'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMode = note.windowMode === 'always_on_top' ? 'desktop' : 'always_on_top';
              void noteService.setWindowMode(note.id, nextMode).then(setNote);
            }}
            title={
              note.windowMode === 'always_on_top'
                ? 'Pinned on top of other windows (click for Desktop mode)'
                : 'Desktop mode (click to Pin Always on Top)'
            }
            className={`rounded p-1 transition ${
              note.windowMode === 'always_on_top'
                ? 'bg-black/20 font-semibold'
                : 'opacity-75 hover:bg-black/10 hover:opacity-100'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              void noteService.create({ color: note.color, windowMode: note.windowMode }, true)
            }
            title="New floating note"
            className="rounded p-1 opacity-75 transition hover:bg-black/10 hover:opacity-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void noteService.hideWindow(note.id)}
            title="Hide note (keeps it saved)"
            className="rounded p-1 opacity-80 transition hover:bg-black/15 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Colors + Appearance Controls Bar */}
      {showAppearance && (
        <div
          className={`space-y-2 border-b px-3 py-2 text-[11px] ${theme.stickyHeader}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium opacity-80">Color</span>
            <div className="flex items-center gap-1.5">
              {(Object.keys(NOTE_COLORS) as NoteColor[]).map((colorKey) => (
                <button
                  key={colorKey}
                  type="button"
                  aria-label={`Color ${NOTE_COLORS[colorKey].label}`}
                  onClick={() => {
                    void noteService.update({ id: note.id, color: colorKey }).then(setNote);
                  }}
                  className={`h-3.5 w-3.5 rounded-full ${NOTE_COLORS[colorKey].swatch} border border-black/25 transition ${
                    note.color === colorKey
                      ? 'scale-125 ring-1 ring-black/70'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex flex-1 items-center gap-1.5">
              <span className="opacity-80">Opacity</span>
              <input
                type="range"
                min={55}
                max={100}
                value={note.opacity ?? 100}
                onChange={(e) => {
                  const opacity = Number(e.target.value);
                  setNote({ ...note, opacity });
                  void noteService.update({ id: note.id, opacity });
                }}
                className="w-full accent-slate-900"
              />
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const fontSize = Math.max(11, (note.fontSize ?? 13) - 1);
                  setNote({ ...note, fontSize });
                  void noteService.update({ id: note.id, fontSize });
                }}
                className="rounded bg-black/15 px-1.5 py-0.5 font-bold hover:bg-black/25"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => {
                  const fontSize = Math.min(20, (note.fontSize ?? 13) + 1);
                  setNote({ ...note, fontSize });
                  void noteService.update({ id: note.id, fontSize });
                }}
                className="rounded bg-black/15 px-1.5 py-0.5 font-bold hover:bg-black/25"
              >
                A+
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editable note body + optional inline checklist */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 select-text">
        <input
          type="text"
          value={title}
          maxLength={200}
          onFocus={() => {
            isFocusedRef.current = true;
          }}
          onBlur={() => {
            isFocusedRef.current = false;
          }}
          onChange={(e) => {
            const val = e.target.value;
            setTitle(val);
            scheduleSave(val, content);
          }}
          placeholder="Untitled Note"
          className="mb-2 w-full bg-transparent text-sm font-bold placeholder-current/45 focus:outline-none"
        />

        <textarea
          value={content}
          style={{ fontSize: `${note.fontSize ?? 13}px` }}
          onFocus={() => {
            isFocusedRef.current = true;
          }}
          onBlur={() => {
            isFocusedRef.current = false;
          }}
          onKeyDown={(e) => {
            const el = e.currentTarget;
            handleListEnter(e, content, (nextVal, cursorPos) => {
              setContent(nextVal);
              scheduleSave(title, nextVal);
              requestAnimationFrame(() => {
                el.selectionStart = cursorPos;
                el.selectionEnd = cursorPos;
              });
            });
          }}
          onChange={(e) => {
            const val = e.target.value;
            setContent(val);
            scheduleSave(title, val);
          }}
          placeholder="Write your note…"
          className="min-h-[120px] flex-1 resize-none bg-transparent leading-relaxed placeholder-current/45 focus:outline-none"
        />

        {showChecklist && (
          <div className="mt-2 border-t border-black/10 pt-2">
            <NoteChecklist noteId={note.id} compact darkText={!isDarkNote} />
          </div>
        )}
      </div>

      {/* Footer status & soft-trash */}
      <footer
        className={`flex items-center justify-between px-3 py-1.5 text-[10px] ${theme.stickyMuted}`}
      >
        <span>
          {saveStatus === 'saving'
            ? 'Saving…'
            : saveStatus === 'saved'
              ? 'Saved'
              : saveStatus === 'error'
                ? 'Save Error'
                : note.windowMode === 'always_on_top'
                  ? 'Pinned on Top'
                  : 'Desktop Mode'}
        </span>

        <button
          type="button"
          onClick={() => {
            void noteService.update({ id: note.id, isTrashed: true, isVisible: false }).then(() =>
              noteService.hideWindow(note.id)
            );
          }}
          title="Move note to Trash"
          className="rounded p-1 opacity-70 transition hover:bg-black/10 hover:text-rose-700 hover:opacity-100"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </footer>
    </div>
  );
}
