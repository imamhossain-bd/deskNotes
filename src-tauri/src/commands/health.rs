use crate::db::{AppDb, DbHealthStatus};
use tauri::State;

#[tauri::command]
pub async fn check_db_health(db: State<'_, AppDb>) -> Result<DbHealthStatus, String> {
    Ok(db.health_check().await)
}

