use serde::Serialize;
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePool, SqlitePoolOptions};
use std::path::PathBuf;
use std::str::FromStr;
use std::time::Duration;
use tracing::{error, info};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DbHealthStatus {
    pub connected: bool,
    pub migrations_applied: bool,
    pub message: String,
}

pub struct AppDb {
    pub pool: Option<SqlitePool>,
    pub init_error: Option<String>,
    pub migrations_applied: bool,
    pub db_path: Option<PathBuf>,
}

impl AppDb {
    pub async fn connect_and_migrate(app_data_dir: PathBuf) -> Self {
        if let Err(err) = std::fs::create_dir_all(&app_data_dir) {
            let msg = format!("Failed to create app data directory: {}", err);
            error!("{}", msg);
            return Self {
                pool: None,
                init_error: Some(msg),
                migrations_applied: false,
                db_path: None,
            };
        }

        let db_path = app_data_dir.join("desknotes.db");
        let db_url = format!("sqlite://{}", db_path.to_string_lossy());

        let connect_opts = match SqliteConnectOptions::from_str(&db_url) {
            Ok(opts) => opts
                .create_if_missing(true)
                .journal_mode(SqliteJournalMode::Wal)
                .foreign_keys(true)
                .busy_timeout(Duration::from_secs(5)),
            Err(err) => {
                let msg = format!("Invalid SQLite path: {}", err);
                error!("{}", msg);
                return Self {
                    pool: None,
                    init_error: Some(msg),
                    migrations_applied: false,
                    db_path: Some(db_path),
                };
            }
        };

        let pool = match SqlitePoolOptions::new()
            .max_connections(5)
            .acquire_timeout(Duration::from_secs(5))
            .connect_with(connect_opts)
            .await
        {
            Ok(pool) => pool,
            Err(err) => {
                let msg = format!("Could not open local SQLite database: {}", err);
                error!("{}", msg);
                return Self {
                    pool: None,
                    init_error: Some(msg),
                    migrations_applied: false,
                    db_path: Some(db_path),
                };
            }
        };

        info!("Connected to embedded SQLite at {}", db_path.display());

        match sqlx::migrate!("./migrations").run(&pool).await {
            Ok(_) => {
                info!("SQLite migrations verified successfully");
                Self {
                    pool: Some(pool),
                    init_error: None,
                    migrations_applied: true,
                    db_path: Some(db_path),
                }
            }
            Err(err) => {
                let msg = format!("Database migration failed: {}", err);
                error!("{}", msg);
                Self {
                    pool: Some(pool),
                    init_error: Some(msg),
                    migrations_applied: false,
                    db_path: Some(db_path),
                }
            }
        }
    }

    pub async fn health_check(&self) -> DbHealthStatus {
        let Some(pool) = &self.pool else {
            return DbHealthStatus {
                connected: false,
                migrations_applied: false,
                message: self
                    .init_error
                    .clone()
                    .unwrap_or_else(|| "Database pool not initialized".to_string()),
            };
        };

        match sqlx::query_scalar::<_, i32>("SELECT 1")
            .fetch_one(pool)
            .await
        {
            Ok(_) => DbHealthStatus {
                connected: true,
                migrations_applied: self.migrations_applied,
                message: if self.migrations_applied {
                    "Local SQLite Ready".to_string()
                } else {
                    self.init_error
                        .clone()
                        .unwrap_or_else(|| "Connected, but migrations did not complete".to_string())
                },
            },
            Err(err) => DbHealthStatus {
                connected: false,
                migrations_applied: self.migrations_applied,
                message: format!("SQLite ping failed: {}", err),
            },
        }
    }
}
