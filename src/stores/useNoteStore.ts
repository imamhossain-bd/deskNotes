import { create } from 'zustand';
import { noteService } from '../services/noteService';
import type {
  CreateNoteInput,
  DbHealthStatus,
  Note,
  NoteFilter,
  SaveStatus,
  UpdateNoteInput,
} from '../types/note';

interface NoteState {
  notes: Note[];
  selectedNoteId: string | null;
  filter: NoteFilter;
  loading: boolean;
  error: string | null;
  saveStatus: SaveStatus;
  dbHealth: DbHealthStatus | null;

  checkHealth: () => Promise<void>;
  fetchNotes: () => Promise<void>;
  setFilter: (patch: Partial<NoteFilter>) => void;
  selectNote: (id: string | null) => void;
  createNote: (input?: CreateNoteInput) => Promise<Note | null>;
  updateNote: (input: UpdateNoteInput) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  setSaveStatus: (status: SaveStatus) => void;
}

export const useNoteStore = create<NoteState>((set, get) => ({
  notes: [],
  selectedNoteId: null,
  filter: {
    search: '',
    color: '',
    pinnedOnly: false,
    includeArchived: false,
    includeTrashed: false,
  },
  loading: false,
  error: null,
  saveStatus: 'idle',
  dbHealth: null,

  checkHealth: async () => {
    try {
      const dbHealth = await noteService.checkDbHealth();
      set({ dbHealth });
    } catch (err) {
      set({
        dbHealth: {
          connected: false,
          migrationsApplied: false,
          message: err instanceof Error ? err.message : String(err),
        },
      });
    }
  },

  fetchNotes: async () => {
    set({ loading: true, error: null });
    try {
      const notes = await noteService.list(get().filter);
      const currentSelected = get().selectedNoteId;
      const stillExists = notes.some((n) => n.id === currentSelected);
      set({
        notes,
        loading: false,
        selectedNoteId: stillExists ? currentSelected : notes[0]?.id ?? null,
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },

  setFilter: (patch) => {
    set((state) => ({ filter: { ...state.filter, ...patch } }));
    void get().fetchNotes();
  },

  selectNote: (id) => set({ selectedNoteId: id }),

  createNote: async (input = {}) => {
    set({ error: null, saveStatus: 'saving' });
    try {
      const created = await noteService.create(input);
      set((state) => ({
        notes: [created, ...state.notes],
        selectedNoteId: created.id,
        saveStatus: 'saved',
      }));
      return created;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : String(err),
        saveStatus: 'error',
      });
      return null;
    }
  },

  updateNote: async (input) => {
    set({ saveStatus: 'saving', error: null });
    try {
      const updated = await noteService.update(input);
      set((state) => ({
        notes: state.notes.map((n) => (n.id === updated.id ? updated : n)),
        saveStatus: 'saved',
      }));
    } catch (err) {
      set({
        saveStatus: 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },

  deleteNote: async (id) => {
    set({ error: null });
    try {
      await noteService.remove(id);
      set((state) => {
        const remaining = state.notes.filter((n) => n.id !== id);
        return {
          notes: remaining,
          selectedNoteId:
            state.selectedNoteId === id ? remaining[0]?.id ?? null : state.selectedNoteId,
        };
      });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
    }
  },

  setSaveStatus: (saveStatus) => set({ saveStatus }),
}));

