export type NoteColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'slate';

export type WindowMode = 'desktop' | 'always_on_top';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Note {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  windowMode: WindowMode;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  opacity: number;
  fontSize: number;
  monitorId: string | null;
  isPinned: boolean;
  isVisible: boolean;
  isArchived: boolean;
  isTrashed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteInput {
  title?: string;
  content?: string;
  color?: NoteColor;
  windowMode?: WindowMode;
}

export interface UpdateNoteInput {
  id: string;
  title?: string;
  content?: string;
  color?: NoteColor;
  windowMode?: WindowMode;
  positionX?: number;
  positionY?: number;
  width?: number;
  height?: number;
  opacity?: number;
  fontSize?: number;
  isPinned?: boolean;
  isVisible?: boolean;
  isArchived?: boolean;
  isTrashed?: boolean;
}

export interface NoteFilter {
  search?: string;
  color?: NoteColor | '';
  tagId?: string;
  pinnedOnly?: boolean;
  includeArchived?: boolean;
  includeTrashed?: boolean;
  trashedOnly?: boolean;
}

export interface ChecklistItem {
  id: string;
  noteId: string;
  label: string;
  isCompleted: boolean;
  sortOrder: number;
  priority: TaskPriority;
  dueAt: string | null;
  estimatedMinutes: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistTaskWithNote {
  id: string;
  noteId: string;
  noteTitle: string;
  noteColor: NoteColor;
  label: string;
  isCompleted: boolean;
  sortOrder: number;
  priority: TaskPriority;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Reminder {
  id: string;
  noteId: string;
  noteTitle: string;
  remindAtUtc: string;
  repeatRule: string | null;
  snoozedUntilUtc: string | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BackupResult {
  path: string;
  noteCount: number;
}

export interface DbHealthStatus {
  connected: boolean;
  migrationsApplied: boolean;
  message: string;
}

export const NOTE_COLORS: Record<
  NoteColor,
  {
    label: string;
    cardBg: string;
    cardBorder: string;
    accent: string;
    swatch: string;
    stickyBg: string;
    stickyHeader: string;
    stickyText: string;
    stickyMuted: string;
  }
> = {
  yellow: {
    label: 'Amber',
    cardBg: 'bg-amber-950/35',
    cardBorder: 'border-amber-500/40',
    accent: 'text-amber-300',
    swatch: 'bg-amber-400',
    stickyBg: 'bg-amber-200',
    stickyHeader: 'bg-amber-300/90 border-amber-400/60',
    stickyText: 'text-slate-900',
    stickyMuted: 'text-amber-900/70',
  },
  blue: {
    label: 'Sky',
    cardBg: 'bg-sky-950/35',
    cardBorder: 'border-sky-500/40',
    accent: 'text-sky-300',
    swatch: 'bg-sky-400',
    stickyBg: 'bg-sky-200',
    stickyHeader: 'bg-sky-300/90 border-sky-400/60',
    stickyText: 'text-slate-900',
    stickyMuted: 'text-sky-900/70',
  },
  green: {
    label: 'Emerald',
    cardBg: 'bg-emerald-950/35',
    cardBorder: 'border-emerald-500/40',
    accent: 'text-emerald-300',
    swatch: 'bg-emerald-400',
    stickyBg: 'bg-emerald-200',
    stickyHeader: 'bg-emerald-300/90 border-emerald-400/60',
    stickyText: 'text-slate-900',
    stickyMuted: 'text-emerald-900/70',
  },
  pink: {
    label: 'Rose',
    cardBg: 'bg-rose-950/35',
    cardBorder: 'border-rose-500/40',
    accent: 'text-rose-300',
    swatch: 'bg-rose-400',
    stickyBg: 'bg-rose-200',
    stickyHeader: 'bg-rose-300/90 border-rose-400/60',
    stickyText: 'text-slate-900',
    stickyMuted: 'text-rose-900/70',
  },
  purple: {
    label: 'Violet',
    cardBg: 'bg-violet-950/35',
    cardBorder: 'border-violet-500/40',
    accent: 'text-violet-300',
    swatch: 'bg-violet-400',
    stickyBg: 'bg-violet-200',
    stickyHeader: 'bg-violet-300/90 border-violet-400/60',
    stickyText: 'text-slate-900',
    stickyMuted: 'text-violet-900/70',
  },
  slate: {
    label: 'Slate',
    cardBg: 'bg-slate-900/70',
    cardBorder: 'border-slate-600/50',
    accent: 'text-slate-300',
    swatch: 'bg-slate-400',
    stickyBg: 'bg-slate-800',
    stickyHeader: 'bg-slate-900/90 border-slate-700',
    stickyText: 'text-slate-100',
    stickyMuted: 'text-slate-400',
  },
};

