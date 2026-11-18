use crate::db::AppDb;
use crate::models::note::CreateNoteInput;
use crate::services::note_service;
use crate::windows;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager,
};

pub fn setup_tray(app: &AppHandle) -> Result<(), String> {
    let show_all = MenuItem::with_id(app, "show_all", "Show All Notes", true, None::<&str>)
        .map_err(|e| e.to_string())?;
    let hide_all = MenuItem::with_id(app, "hide_all", "Hide All Notes", true, None::<&str>)
        .map_err(|e| e.to_string())?;
    let new_note = MenuItem::with_id(app, "new_note", "New Floating Note", true, None::<&str>)
        .map_err(|e| e.to_string())?;
    let open_dashboard = MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)
        .map_err(|e| e.to_string())?;
    let sep = PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?;
    let quit = MenuItem::with_id(app, "quit", "Quit DeskNotes", true, None::<&str>)
        .map_err(|e| e.to_string())?;

    let menu = Menu::with_items(
        app,
        &[&new_note, &show_all, &hide_all, &open_dashboard, &sep, &quit],
    )
    .map_err(|e| e.to_string())?;

    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("DeskNotes")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open_dashboard" => {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            }
            "new_note" => {
                let app_c = app.clone();
                tauri::async_runtime::spawn(async move {
                    let db = app_c.state::<AppDb>();
                    if let Some(pool) = &db.pool {
                        if let Ok(note) = note_service::create_note(
                            pool,
                            CreateNoteInput {
                                title: None,
                                content: None,
                                color: Some("yellow".to_string()),
                                window_mode: Some("always_on_top".to_string()),
                            },
                        )
                        .await
                        {
                            let _ = windows::open_note_window(&app_c, &note);
                            let _ = app_c.emit("notes-changed", ());
                        }
                    }
                });
            }
            "show_all" => {
                let app_c = app.clone();
                tauri::async_runtime::spawn(async move {
                    let db = app_c.state::<AppDb>();
                    if let Some(pool) = &db.pool {
                        let _ = windows::show_all_notes(&app_c, pool).await;
                    }
                });
            }
            "hide_all" => {
                let app_c = app.clone();
                tauri::async_runtime::spawn(async move {
                    let db = app_c.state::<AppDb>();
                    if let Some(pool) = &db.pool {
                        let _ = windows::hide_all_notes(&app_c, pool).await;
                    }
                });
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        });

    if let Some(icon) = app.default_window_icon().cloned() {
        builder = builder.icon(icon);
    }

    builder.build(app).map_err(|e| e.to_string())?;
    Ok(())
}
