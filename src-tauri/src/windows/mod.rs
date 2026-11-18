use crate::db::AppDb;
use crate::models::note::{Note, UpdateNoteInput};
use crate::services::note_service;
use sqlx::SqlitePool;
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl,
    WebviewWindowBuilder, WindowEvent,
};
use tracing::{error, info};

pub fn window_label_for_note(note_id: &str) -> String {
    format!("note-{}", note_id)
}

fn sanitize_position(app: &AppHandle, x: i32, y: i32, width: i32, height: i32) -> (i32, i32) {
    if let Ok(Some(monitor)) = app.primary_monitor() {
        let size = monitor.size();
        let pos = monitor.position();
        let min_x = pos.x;
        let min_y = pos.y;
        let max_x = pos.x + size.width as i32 - width.min(200);
        let max_y = pos.y + size.height as i32 - height.min(120);

        if x < min_x - 40 || x > max_x || y < min_y - 20 || y > max_y {
            return (pos.x + 120, pos.y + 120);
        }
    }
    (x.max(0), y.max(0))
}

pub fn open_note_window(app: &AppHandle, note: &Note) -> Result<(), String> {
    let label = window_label_for_note(&note.id);

    if let Some(existing) = app.get_webview_window(&label) {
        let _ = existing.show();
        let _ = existing.set_always_on_top(note.window_mode == "always_on_top");
        let _ = existing.set_focus();
        return Ok(());
    }

    let width = note.width.max(240) as f64;
    let height = note.height.max(200) as f64;
    let (safe_x, safe_y) = sanitize_position(app, note.position_x, note.position_y, note.width, note.height);

    let url = WebviewUrl::App(format!("index.html?noteId={}", note.id).into());
    let title = if note.title.trim().is_empty() {
        "DeskNote".to_string()
    } else {
        format!("DeskNote — {}", note.title)
    };

    let window = WebviewWindowBuilder::new(app, &label, url)
        .title(&title)
        .inner_size(width, height)
        .min_inner_size(240.0, 200.0)
        .position(safe_x as f64, safe_y as f64)
        .decorations(false)
        .resizable(true)
        .always_on_top(note.window_mode == "always_on_top")
        .skip_taskbar(false)
        .build()
        .map_err(|e| format!("Failed to create sticky note window: {}", e))?;

    let app_handle = app.clone();
    let note_id = note.id.clone();

    window.on_window_event(move |event| match event {
        WindowEvent::Moved(PhysicalPosition { x, y }) => {
            let app_c = app_handle.clone();
            let id_c = note_id.clone();
            let x_val = *x;
            let y_val = *y;
            tauri::async_runtime::spawn(async move {
                let db = app_c.state::<AppDb>();
                if let Some(pool) = &db.pool {
                    let _ = note_service::update_note(
                        pool,
                        UpdateNoteInput {
                            id: id_c,
                            position_x: Some(x_val),
                            position_y: Some(y_val),
                            ..Default::default()
                        },
                    )
                    .await;
                }
            });
        }
        WindowEvent::Resized(PhysicalSize { width, height }) => {
            let app_c = app_handle.clone();
            let id_c = note_id.clone();
            let w_val = *width as i32;
            let h_val = *height as i32;
            if w_val >= 220 && h_val >= 180 {
                tauri::async_runtime::spawn(async move {
                    let db = app_c.state::<AppDb>();
                    if let Some(pool) = &db.pool {
                        let _ = note_service::update_note(
                            pool,
                            UpdateNoteInput {
                                id: id_c,
                                width: Some(w_val),
                                height: Some(h_val),
                                ..Default::default()
                            },
                        )
                        .await;
                    }
                });
            }
        }
        _ => {}
    });

    info!("Opened sticky note window {}", label);
    Ok(())
}

pub fn close_note_window(app: &AppHandle, note_id: &str) -> Result<(), String> {
    let label = window_label_for_note(note_id);
    if let Some(win) = app.get_webview_window(&label) {
        win.close()
            .map_err(|e| format!("Failed to close sticky note window: {}", e))?;
    }
    Ok(())
}

pub fn apply_window_mode(app: &AppHandle, note_id: &str, mode: &str) -> Result<(), String> {
    let label = window_label_for_note(note_id);
    if let Some(win) = app.get_webview_window(&label) {
        win.set_always_on_top(mode == "always_on_top")
            .map_err(|e| format!("Failed to set always_on_top: {}", e))?;
    }
    Ok(())
}

pub async fn open_all_visible_notes(app: &AppHandle, pool: &SqlitePool) {
    match note_service::list_notes(pool, Default::default()).await {
        Ok(notes) => {
            for note in notes.into_iter().filter(|n| n.is_visible) {
                if let Err(err) = open_note_window(app, &note) {
                    error!("Could not restore sticky note {}: {}", note.id, err);
                }
            }
        }
        Err(err) => {
            error!("Failed to load visible notes on startup: {}", err);
        }
    }
}

pub async fn show_all_notes(app: &AppHandle, pool: &SqlitePool) -> Result<(), String> {
    let notes = note_service::list_notes(pool, Default::default())
        .await
        .map_err(|e| format!("Failed to list notes: {}", e))?;

    for note in notes {
        let _ = note_service::update_note(
            pool,
            UpdateNoteInput {
                id: note.id.clone(),
                is_visible: Some(true),
                ..Default::default()
            },
        )
        .await;
        open_note_window(app, &note)?;
    }

    let _ = app.emit("notes-changed", ());
    Ok(())
}

pub async fn hide_all_notes(app: &AppHandle, pool: &SqlitePool) -> Result<(), String> {
    let notes = note_service::list_notes(pool, Default::default())
        .await
        .map_err(|e| format!("Failed to list notes: {}", e))?;

    for note in notes {
        let _ = note_service::update_note(
            pool,
            UpdateNoteInput {
                id: note.id.clone(),
                is_visible: Some(false),
                ..Default::default()
            },
        )
        .await;
        let _ = close_note_window(app, &note.id);
    }

    let _ = app.emit("notes-changed", ());
    Ok(())
}
