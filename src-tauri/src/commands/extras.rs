use crate::db::AppDb;
use crate::models::extras::{
    ChecklistItem, ChecklistTaskWithNote, CreateChecklistItemInput, CreateReminderInput, Reminder,
    Tag, UpdateChecklistItemInput,
};
use crate::models::note::NoteFilter;
use crate::services::{extras_service, note_service};
use chrono::Utc;
use serde::Serialize;
use sqlx::SqlitePool;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_autostart::ManagerExt;

fn require_pool<'a>(db: &'a State<'_, AppDb>) -> Result<&'a SqlitePool, String> {
    if !db.migrations_applied {
        return Err(db
            .init_error
            .clone()
            .unwrap_or_else(|| "Database migrations have not been applied".to_string()));
    }
    db.pool
        .as_ref()
        .ok_or_else(|| "Local SQLite database is unavailable".to_string())
}

// ---------- CHECKLISTS ----------

#[tauri::command]
pub async fn list_checklist_items(
    db: State<'_, AppDb>,
    note_id: String,
) -> Result<Vec<ChecklistItem>, String> {
    let pool = require_pool(&db)?;
    extras_service::list_checklist_items(pool, &note_id)
        .await
        .map_err(|e| format!("Failed to list checklist items: {}", e))
}

#[tauri::command]
pub async fn list_all_tasks(db: State<'_, AppDb>) -> Result<Vec<ChecklistTaskWithNote>, String> {
    let pool = require_pool(&db)?;
    extras_service::list_all_tasks(pool)
        .await
        .map_err(|e| format!("Failed to list tasks: {}", e))
}

#[tauri::command]
pub async fn add_checklist_item(
    app: AppHandle,
    db: State<'_, AppDb>,
    input: CreateChecklistItemInput,
) -> Result<ChecklistItem, String> {
    let pool = require_pool(&db)?;
    let item = extras_service::add_checklist_item(pool, input)
        .await
        .map_err(|e| format!("Failed to add checklist item: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(item)
}

#[tauri::command]
pub async fn update_checklist_item(
    app: AppHandle,
    db: State<'_, AppDb>,
    input: UpdateChecklistItemInput,
) -> Result<ChecklistItem, String> {
    let pool = require_pool(&db)?;
    let item = extras_service::update_checklist_item(pool, input)
        .await
        .map_err(|e| format!("Failed to update checklist item: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(item)
}

#[tauri::command]
pub async fn delete_checklist_item(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    extras_service::delete_checklist_item(pool, &id)
        .await
        .map_err(|e| format!("Failed to delete checklist item: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

#[tauri::command]
pub async fn reorder_checklist_items(
    app: AppHandle,
    db: State<'_, AppDb>,
    item_ids: Vec<String>,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    extras_service::reorder_checklist_items(pool, item_ids)
        .await
        .map_err(|e| format!("Failed to reorder checklist items: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

// ---------- TAGS ----------

#[tauri::command]
pub async fn list_tags(db: State<'_, AppDb>) -> Result<Vec<Tag>, String> {
    let pool = require_pool(&db)?;
    extras_service::list_tags(pool)
        .await
        .map_err(|e| format!("Failed to list tags: {}", e))
}

#[tauri::command]
pub async fn list_note_tags(db: State<'_, AppDb>, note_id: String) -> Result<Vec<Tag>, String> {
    let pool = require_pool(&db)?;
    extras_service::list_note_tags(pool, &note_id)
        .await
        .map_err(|e| format!("Failed to list note tags: {}", e))
}

#[tauri::command]
pub async fn add_tag_to_note(
    app: AppHandle,
    db: State<'_, AppDb>,
    note_id: String,
    tag_name: String,
    color: Option<String>,
) -> Result<Tag, String> {
    let pool = require_pool(&db)?;
    let tag = extras_service::add_tag_to_note(pool, &note_id, &tag_name, color)
        .await
        .map_err(|e| format!("Failed to add tag: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(tag)
}

#[tauri::command]
pub async fn remove_tag_from_note(
    app: AppHandle,
    db: State<'_, AppDb>,
    note_id: String,
    tag_id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    extras_service::remove_tag_from_note(pool, &note_id, &tag_id)
        .await
        .map_err(|e| format!("Failed to remove tag: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

// ---------- REMINDERS ----------

#[tauri::command]
pub async fn list_reminders(db: State<'_, AppDb>) -> Result<Vec<Reminder>, String> {
    let pool = require_pool(&db)?;
    extras_service::list_reminders(pool)
        .await
        .map_err(|e| format!("Failed to list reminders: {}", e))
}

#[tauri::command]
pub async fn create_reminder(
    app: AppHandle,
    db: State<'_, AppDb>,
    input: CreateReminderInput,
) -> Result<Reminder, String> {
    let pool = require_pool(&db)?;
    let reminder = extras_service::create_reminder(pool, input)
        .await
        .map_err(|e| format!("Failed to create reminder: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(reminder)
}

#[tauri::command]
pub async fn snooze_reminder(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
    minutes: i64,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    extras_service::snooze_reminder(pool, &id, minutes)
        .await
        .map_err(|e| format!("Failed to snooze reminder: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

#[tauri::command]
pub async fn complete_reminder(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    extras_service::complete_reminder(pool, &id)
        .await
        .map_err(|e| format!("Failed to complete reminder: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

#[tauri::command]
pub async fn delete_reminder(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    extras_service::delete_reminder(pool, &id)
        .await
        .map_err(|e| format!("Failed to delete reminder: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

// ---------- BACKUP & AUTOSTART (CROSS-PLATFORM) ----------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupResult {
    pub path: String,
    pub note_count: usize,
}

#[tauri::command]
pub async fn export_backup_json(
    app: AppHandle,
    db: State<'_, AppDb>,
) -> Result<BackupResult, String> {
    let pool = require_pool(&db)?;
    let notes = note_service::list_notes(
        pool,
        NoteFilter {
            include_archived: Some(true),
            include_trashed: Some(true),
            ..Default::default()
        },
    )
    .await
    .map_err(|e| format!("Failed to read notes for backup: {}", e))?;
    let tasks = extras_service::list_all_tasks(pool)
        .await
        .map_err(|e| format!("Failed to read tasks for backup: {}", e))?;
    let tags = extras_service::list_tags(pool)
        .await
        .map_err(|e| format!("Failed to read tags for backup: {}", e))?;
    let reminders = extras_service::list_reminders(pool)
        .await
        .map_err(|e| format!("Failed to read reminders for backup: {}", e))?;

    let app_data = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {}", e))?;
    let backup_dir = app_data.join("backups");
    std::fs::create_dir_all(&backup_dir)
        .map_err(|e| format!("Failed to create backup dir: {}", e))?;

    let stamp = Utc::now().format("%Y%m%d-%H%M%S");
    let file_path = backup_dir.join(format!("desknotes-backup-{}.json", stamp));

    let payload = serde_json::json!({
        "exportedAt": Utc::now(),
        "notes": notes,
        "tasks": tasks,
        "tags": tags,
        "reminders": reminders,
    });

    let json = serde_json::to_string_pretty(&payload)
        .map_err(|e| format!("Failed to serialize backup: {}", e))?;
    std::fs::write(&file_path, json)
        .map_err(|e| format!("Failed to write backup file: {}", e))?;

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = std::fs::set_permissions(&file_path, std::fs::Permissions::from_mode(0o600));
    }

    Ok(BackupResult {
        path: file_path.to_string_lossy().to_string(),
        note_count: notes.len(),
    })
}

#[tauri::command]
pub fn get_autostart_enabled(app: AppHandle) -> Result<bool, String> {
    app.autolaunch()
        .is_enabled()
        .map_err(|e| format!("Failed to query autostart state: {}", e))
}

#[tauri::command]
pub fn set_autostart_enabled(app: AppHandle, enabled: bool) -> Result<bool, String> {
    let autolaunch = app.autolaunch();
    if enabled {
        autolaunch
            .enable()
            .map_err(|e| format!("Failed to enable autostart: {}", e))?;
    } else {
        autolaunch
            .disable()
            .map_err(|e| format!("Failed to disable autostart: {}", e))?;
    }
    autolaunch
        .is_enabled()
        .map_err(|e| format!("Failed to query autostart state: {}", e))
}
