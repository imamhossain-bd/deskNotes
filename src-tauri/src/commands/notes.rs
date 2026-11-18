use crate::db::AppDb;
use crate::models::note::{CreateNoteInput, Note, NoteFilter, UpdateNoteInput};
use crate::services::note_service;
use crate::windows;
use sqlx::SqlitePool;
use tauri::{AppHandle, Emitter, State};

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

#[tauri::command]
pub async fn list_notes(
    db: State<'_, AppDb>,
    filter: Option<NoteFilter>,
) -> Result<Vec<Note>, String> {
    let pool = require_pool(&db)?;
    note_service::list_notes(pool, filter.unwrap_or_default())
        .await
        .map_err(|e| format!("Failed to list notes: {}", e))
}

#[tauri::command]
pub async fn get_note(db: State<'_, AppDb>, id: String) -> Result<Note, String> {
    let pool = require_pool(&db)?;
    note_service::get_note_by_id(pool, &id)
        .await
        .map_err(|e| format!("Failed to fetch note: {}", e))
}

#[tauri::command]
pub async fn create_note(
    app: AppHandle,
    db: State<'_, AppDb>,
    input: CreateNoteInput,
    open_window: Option<bool>,
) -> Result<Note, String> {
    let pool = require_pool(&db)?;
    let note = note_service::create_note(pool, input)
        .await
        .map_err(|e| format!("Failed to create note: {}", e))?;

    if open_window.unwrap_or(true) {
        windows::open_note_window(&app, &note)?;
    }
    let _ = app.emit("notes-changed", ());
    Ok(note)
}

#[tauri::command]
pub async fn update_note(
    app: AppHandle,
    db: State<'_, AppDb>,
    input: UpdateNoteInput,
) -> Result<Note, String> {
    let pool = require_pool(&db)?;
    let mode_changed = input.window_mode.clone();
    let updated = note_service::update_note(pool, input)
        .await
        .map_err(|e| format!("Failed to update note: {}", e))?;

    if let Some(mode) = mode_changed {
        let _ = windows::apply_window_mode(&app, &updated.id, &mode);
    }
    let _ = app.emit("notes-changed", ());
    Ok(updated)
}

#[tauri::command]
pub async fn delete_note(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    let _ = windows::close_note_window(&app, &id);
    note_service::delete_note(pool, &id)
        .await
        .map_err(|e| format!("Failed to delete note: {}", e))?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

#[tauri::command]
pub async fn set_note_window_mode(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
    window_mode: String,
) -> Result<Note, String> {
    let pool = require_pool(&db)?;
    let updated = note_service::update_note(
        pool,
        UpdateNoteInput {
            id: id.clone(),
            window_mode: Some(window_mode.clone()),
            ..Default::default()
        },
    )
    .await
    .map_err(|e| format!("Failed to update window mode: {}", e))?;

    let _ = windows::apply_window_mode(&app, &id, &window_mode);
    let _ = app.emit("notes-changed", ());
    Ok(updated)
}

#[tauri::command]
pub async fn open_note_window(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    let note = note_service::update_note(
        pool,
        UpdateNoteInput {
            id,
            is_visible: Some(true),
            ..Default::default()
        },
    )
    .await
    .map_err(|e| format!("Failed to open note: {}", e))?;

    windows::open_note_window(&app, &note)?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

#[tauri::command]
pub async fn duplicate_note(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
    open_window: Option<bool>,
) -> Result<Note, String> {
    let pool = require_pool(&db)?;
    let note = note_service::duplicate_note(pool, &id)
        .await
        .map_err(|e| format!("Failed to duplicate note: {}", e))?;

    if open_window.unwrap_or(true) {
        windows::open_note_window(&app, &note)?;
    }
    let _ = app.emit("notes-changed", ());
    Ok(note)
}

#[tauri::command]
pub async fn hide_note_window(
    app: AppHandle,
    db: State<'_, AppDb>,
    id: String,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    let _ = note_service::update_note(
        pool,
        UpdateNoteInput {
            id: id.clone(),
            is_visible: Some(false),
            ..Default::default()
        },
    )
    .await
    .map_err(|e| format!("Failed to hide note: {}", e))?;

    windows::close_note_window(&app, &id)?;
    let _ = app.emit("notes-changed", ());
    Ok(())
}

#[tauri::command]
pub async fn show_all_note_windows(
    app: AppHandle,
    db: State<'_, AppDb>,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    windows::show_all_notes(&app, pool).await
}

#[tauri::command]
pub async fn hide_all_note_windows(
    app: AppHandle,
    db: State<'_, AppDb>,
) -> Result<(), String> {
    let pool = require_pool(&db)?;
    windows::hide_all_notes(&app, pool).await
}
