use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: String,
    pub title: String,
    pub content: String,
    pub color: String,
    pub window_mode: String,
    pub position_x: i32,
    pub position_y: i32,
    pub width: i32,
    pub height: i32,
    pub opacity: i32,
    pub font_size: i32,
    pub monitor_id: Option<String>,
    pub is_pinned: bool,
    pub is_visible: bool,
    pub is_archived: bool,
    pub is_trashed: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateNoteInput {
    pub title: Option<String>,
    pub content: Option<String>,
    pub color: Option<String>,
    pub window_mode: Option<String>,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateNoteInput {
    pub id: String,
    pub title: Option<String>,
    pub content: Option<String>,
    pub color: Option<String>,
    pub window_mode: Option<String>,
    pub position_x: Option<i32>,
    pub position_y: Option<i32>,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub opacity: Option<i32>,
    pub font_size: Option<i32>,
    pub is_pinned: Option<bool>,
    pub is_visible: Option<bool>,
    pub is_archived: Option<bool>,
    pub is_trashed: Option<bool>,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct NoteFilter {
    pub search: Option<String>,
    pub color: Option<String>,
    pub tag_id: Option<String>,
    pub pinned_only: Option<bool>,
    pub include_archived: Option<bool>,
    pub include_trashed: Option<bool>,
    pub trashed_only: Option<bool>,
}
