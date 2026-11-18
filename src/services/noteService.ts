import { invoke } from '@tauri-apps/api/core';
import type {
  BackupResult,
  ChecklistItem,
  ChecklistTaskWithNote,
  CreateNoteInput,
  DbHealthStatus,
  Note,
  NoteFilter,
  Reminder,
  Tag,
  TaskPriority,
  UpdateNoteInput,
  WindowMode,
} from '../types/note';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

let previewNotes: Note[] = [];

export const noteService = {
  async checkDbHealth(): Promise<DbHealthStatus> {
    if (!isTauriRuntime()) {
      return {
        connected: false,
        migrationsApplied: false,
        message: 'Browser preview mode (run `npm run tauri dev` for MySQL 8.2 backend)',
      };
    }
    return invoke<DbHealthStatus>('check_db_health');
  },

  async list(filter?: NoteFilter): Promise<Note[]> {
    if (!isTauriRuntime()) {
      return previewNotes.filter((n) => {
        if (filter?.trashedOnly) return n.isTrashed;
        if (!filter?.includeTrashed && n.isTrashed) return false;
        if (!filter?.includeArchived && n.isArchived) return false;
        if (filter?.pinnedOnly && !n.isPinned) return false;
        if (filter?.color && n.color !== filter.color) return false;
        if (filter?.search) {
          const q = filter.search.toLowerCase();
          return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
        }
        return true;
      });
    }
    return invoke<Note[]>('list_notes', { filter: filter ?? {} });
  },

  async get(id: string): Promise<Note> {
    if (!isTauriRuntime()) {
      const found = previewNotes.find((n) => n.id === id);
      if (!found) throw new Error('Note not found');
      return found;
    }
    return invoke<Note>('get_note', { id });
  },

  async create(input: CreateNoteInput, openWindow = true): Promise<Note> {
    if (!isTauriRuntime()) {
      const now = new Date().toISOString();
      const note: Note = {
        id: crypto.randomUUID(),
        title: input.title?.trim() || 'Untitled Note',
        content: input.content ?? '',
        color: input.color ?? 'yellow',
        windowMode: input.windowMode ?? 'desktop',
        positionX: 120,
        positionY: 120,
        width: 320,
        height: 360,
        opacity: 100,
        fontSize: 13,
        monitorId: null,
        isPinned: false,
        isVisible: true,
        isArchived: false,
        isTrashed: false,
        createdAt: now,
        updatedAt: now,
      };
      previewNotes = [note, ...previewNotes];
      return note;
    }
    return invoke<Note>('create_note', { input, openWindow });
  },

  async duplicate(id: string, openWindow = true): Promise<Note> {
    if (!isTauriRuntime()) {
      const orig = await this.get(id);
      return this.create(
        {
          title: `${orig.title} (Copy)`,
          content: orig.content,
          color: orig.color,
          windowMode: orig.windowMode,
        },
        openWindow
      );
    }
    return invoke<Note>('duplicate_note', { id, openWindow });
  },

  async update(input: UpdateNoteInput): Promise<Note> {
    if (!isTauriRuntime()) {
      const idx = previewNotes.findIndex((n) => n.id === input.id);
      if (idx === -1) throw new Error('Note not found');
      const updated: Note = {
        ...previewNotes[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      previewNotes[idx] = updated;
      return updated;
    }
    return invoke<Note>('update_note', { input });
  },

  async remove(id: string): Promise<void> {
    if (!isTauriRuntime()) {
      previewNotes = previewNotes.filter((n) => n.id !== id);
      return;
    }
    return invoke<void>('delete_note', { id });
  },

  async setWindowMode(id: string, windowMode: WindowMode): Promise<Note> {
    if (!isTauriRuntime()) {
      return this.update({ id, windowMode });
    }
    return invoke<Note>('set_note_window_mode', { id, windowMode });
  },

  async openWindow(id: string): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('open_note_window', { id });
  },

  async hideWindow(id: string): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('hide_note_window', { id });
  },

  async showAllWindows(): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('show_all_note_windows');
  },

  async hideAllWindows(): Promise<void> {
    if (!isTauriRuntime()) return;
    return invoke<void>('hide_all_note_windows');
  },

  // ---------- CHECKLISTS ----------
  async listChecklist(noteId: string): Promise<ChecklistItem[]> {
    if (!isTauriRuntime()) return [];
    return invoke<ChecklistItem[]>('list_checklist_items', { noteId });
  },

  async listAllTasks(): Promise<ChecklistTaskWithNote[]> {
    if (!isTauriRuntime()) return [];
    return invoke<ChecklistTaskWithNote[]>('list_all_tasks');
  },

  async addChecklistItem(
    noteId: string,
    label: string,
    priority: TaskPriority = 'medium',
    dueAt?: string | null
  ): Promise<ChecklistItem> {
    return invoke<ChecklistItem>('add_checklist_item', {
      input: { noteId, label, priority, dueAt: dueAt ?? null },
    });
  },

  async updateChecklistItem(input: {
    id: string;
    label?: string;
    isCompleted?: boolean;
    priority?: TaskPriority;
    dueAt?: string | null;
    clearDueAt?: boolean;
  }): Promise<ChecklistItem> {
    return invoke<ChecklistItem>('update_checklist_item', { input });
  },

  async deleteChecklistItem(id: string): Promise<void> {
    return invoke<void>('delete_checklist_item', { id });
  },

  // ---------- TAGS ----------
  async listTags(): Promise<Tag[]> {
    if (!isTauriRuntime()) return [];
    return invoke<Tag[]>('list_tags');
  },

  async listNoteTags(noteId: string): Promise<Tag[]> {
    if (!isTauriRuntime()) return [];
    return invoke<Tag[]>('list_note_tags', { noteId });
  },

  async addTagToNote(noteId: string, tagName: string): Promise<Tag> {
    return invoke<Tag>('add_tag_to_note', { noteId, tagName });
  },

  async removeTagFromNote(noteId: string, tagId: string): Promise<void> {
    return invoke<void>('remove_tag_from_note', { noteId, tagId });
  },

  // ---------- REMINDERS ----------
  async listReminders(): Promise<Reminder[]> {
    if (!isTauriRuntime()) return [];
    return invoke<Reminder[]>('list_reminders');
  },

  async createReminder(
    noteId: string,
    remindAtUtc: string,
    repeatRule?: string | null
  ): Promise<Reminder> {
    return invoke<Reminder>('create_reminder', {
      input: { noteId, remindAtUtc, repeatRule: repeatRule ?? null },
    });
  },

  async snoozeReminder(id: string, minutes: number): Promise<void> {
    return invoke<void>('snooze_reminder', { id, minutes });
  },

  async completeReminder(id: string): Promise<void> {
    return invoke<void>('complete_reminder', { id });
  },

  async deleteReminder(id: string): Promise<void> {
    return invoke<void>('delete_reminder', { id });
  },

  // ---------- BACKUP & AUTOSTART ----------
  async exportBackupJson(): Promise<BackupResult> {
    return invoke<BackupResult>('export_backup_json');
  },

  async getAutostartEnabled(): Promise<boolean> {
    if (!isTauriRuntime()) return false;
    return invoke<boolean>('get_autostart_enabled');
  },

  async setAutostartEnabled(enabled: boolean): Promise<boolean> {
    return invoke<boolean>('set_autostart_enabled', { enabled });
  },
};
