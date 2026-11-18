mod commands;
mod db;
mod models;
mod services;
mod tray;
mod windows;

use db::AppDb;
use std::collections::HashSet;
use std::time::Duration;
use tauri::{Emitter, Manager};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_notification::NotificationExt;
use tracing::error;
use tracing_subscriber::EnvFilter;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("info,desknotes_lib=debug")),
        )
        .init();

    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![]),
        ))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("failed to resolve app data directory");

            let db = tauri::async_runtime::block_on(AppDb::connect_and_migrate(app_data_dir));
            if let Some(pool) = db.pool.clone() {
                let handle = app.handle().clone();
                let rem_pool = pool.clone();
                tauri::async_runtime::spawn(async move {
                    windows::open_all_visible_notes(&handle, &pool).await;
                });

                // Background reminder watcher (checks every 30s and fires cross-platform OS notification)
                let rem_handle = app.handle().clone();
                tauri::async_runtime::spawn(async move {
                    let mut notified: HashSet<String> = HashSet::new();
                    loop {
                        if let Ok(due) = services::extras_service::fetch_due_reminders(&rem_pool).await {
                            for r in due {
                                let key = format!("{}-{}", r.id, r.updated_at.timestamp());
                                if !notified.contains(&key) {
                                    notified.insert(key);
                                    let _ = rem_handle
                                        .notification()
                                        .builder()
                                        .title("DeskNotes Reminder")
                                        .body(&r.note_title)
                                        .show();
                                    let _ = rem_handle.emit("reminders-due", &r);
                                }
                            }
                        }
                        tokio::time::sleep(Duration::from_secs(30)).await;
                    }
                });
            }
            app.manage(db);

            if let Err(err) = tray::setup_tray(app.handle()) {
                error!("Tray setup failed: {}", err);
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::health::check_db_health,
            commands::notes::list_notes,
            commands::notes::get_note,
            commands::notes::create_note,
            commands::notes::update_note,
            commands::notes::duplicate_note,
            commands::notes::delete_note,
            commands::notes::set_note_window_mode,
            commands::notes::open_note_window,
            commands::notes::hide_note_window,
            commands::notes::show_all_note_windows,
            commands::notes::hide_all_note_windows,
            commands::extras::list_checklist_items,
            commands::extras::list_all_tasks,
            commands::extras::add_checklist_item,
            commands::extras::update_checklist_item,
            commands::extras::delete_checklist_item,
            commands::extras::reorder_checklist_items,
            commands::extras::list_tags,
            commands::extras::list_note_tags,
            commands::extras::add_tag_to_note,
            commands::extras::remove_tag_from_note,
            commands::extras::list_reminders,
            commands::extras::create_reminder,
            commands::extras::snooze_reminder,
            commands::extras::complete_reminder,
            commands::extras::delete_reminder,
            commands::extras::export_backup_json,
            commands::extras::get_autostart_enabled,
            commands::extras::set_autostart_enabled,
        ])
        .run(tauri::generate_context!())
        .expect("error while running DeskNotes");
}
