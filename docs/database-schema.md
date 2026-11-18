# DreamNotes Database Schema

- **Engine**: MySQL 8.2
- **Database**: `dreamnotes`
- **Charset / Collation**: `utf8mb4` / `utf8mb4_unicode_ci`
- **Migrations**: Managed by SQLx in `src-tauri/migrations/`

## Core Tables

1. **`notes`**: Stores note content, color theme, window position/size, display mode (`desktop` or `always_on_top`), visibility, pin, and archive state.
2. **`checklist_items`**: Tasks inside a note with `sort_order`, `is_completed`, `priority`, `due_at`.
3. **`tags` & `note_tags`**: Reusable tags and many-to-many join table.
4. **`reminders`**: Reminder date/time (stored in UTC), repeat rule, snooze, and notification state.
5. **`settings`**: Application preferences (`theme`, `startup`, `default_color`, `backup_policy`).
6. **`_sqlx_migrations`**: SQLx-managed migration history table.

