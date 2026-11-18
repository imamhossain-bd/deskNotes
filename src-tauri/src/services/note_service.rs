use crate::models::note::{CreateNoteInput, Note, NoteFilter, UpdateNoteInput};
use chrono::Utc;
use sqlx::{QueryBuilder, Sqlite, SqlitePool};
use uuid::Uuid;

const NOTE_COLUMNS: &str = "notes.id, notes.title, notes.content, notes.color, notes.window_mode, \
    notes.position_x, notes.position_y, notes.width, notes.height, notes.opacity, notes.font_size, \
    notes.monitor_id, notes.is_pinned, notes.is_visible, notes.is_archived, notes.is_trashed, \
    notes.created_at, notes.updated_at";

pub async fn list_notes(pool: &SqlitePool, filter: NoteFilter) -> Result<Vec<Note>, sqlx::Error> {
    let mut qb: QueryBuilder<Sqlite> = QueryBuilder::new(format!("SELECT {} FROM notes ", NOTE_COLUMNS));

    if let Some(tag_id) = filter.tag_id.as_ref().filter(|t| !t.trim().is_empty()) {
        qb.push("INNER JOIN note_tags nt ON nt.note_id = notes.id AND nt.tag_id = ");
        qb.push_bind(tag_id.trim().to_string());
    }

    qb.push(" WHERE 1=1");

    if filter.trashed_only.unwrap_or(false) {
        qb.push(" AND notes.is_trashed = 1");
    } else if !filter.include_trashed.unwrap_or(false) {
        qb.push(" AND notes.is_trashed = 0");
    }

    if !filter.include_archived.unwrap_or(false) && !filter.trashed_only.unwrap_or(false) {
        qb.push(" AND notes.is_archived = 0");
    }

    if filter.pinned_only.unwrap_or(false) {
        qb.push(" AND notes.is_pinned = 1");
    }

    if let Some(color) = filter.color.as_ref().filter(|c| !c.trim().is_empty()) {
        qb.push(" AND notes.color = ");
        qb.push_bind(color.trim().to_string());
    }

    if let Some(search) = filter.search.as_ref().filter(|s| !s.trim().is_empty()) {
        let pattern = format!("%{}%", search.trim());
        qb.push(" AND (notes.title LIKE ");
        qb.push_bind(pattern.clone());
        qb.push(" OR notes.content LIKE ");
        qb.push_bind(pattern);
        qb.push(")");
    }

    qb.push(" ORDER BY notes.is_pinned DESC, notes.updated_at DESC");

    qb.build_query_as::<Note>().fetch_all(pool).await
}

pub async fn create_note(pool: &SqlitePool, input: CreateNoteInput) -> Result<Note, sqlx::Error> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now();
    let title = input
        .title
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty())
        .unwrap_or_else(|| "Untitled Note".to_string());
    let content = input.content.unwrap_or_default();
    let color = input.color.unwrap_or_else(|| "yellow".to_string());
    let window_mode = match input.window_mode.as_deref() {
        Some("always_on_top") => "always_on_top",
        _ => "desktop",
    };

    sqlx::query(
        "INSERT INTO notes (id, title, content, color, window_mode, created_at, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&title)
    .bind(&content)
    .bind(&color)
    .bind(window_mode)
    .bind(now)
    .bind(now)
    .execute(pool)
    .await?;

    get_note_by_id(pool, &id).await
}

pub async fn get_note_by_id(pool: &SqlitePool, id: &str) -> Result<Note, sqlx::Error> {
    let sql = format!("SELECT {} FROM notes WHERE notes.id = ?", NOTE_COLUMNS);
    sqlx::query_as::<_, Note>(&sql).bind(id).fetch_one(pool).await
}

pub async fn update_note(pool: &SqlitePool, input: UpdateNoteInput) -> Result<Note, sqlx::Error> {
    let existing = get_note_by_id(pool, &input.id).await?;
    let now = Utc::now();

    let title = input.title.unwrap_or(existing.title);
    let content = input.content.unwrap_or(existing.content);
    let color = input.color.unwrap_or(existing.color);
    let window_mode = match input.window_mode.as_deref() {
        Some("always_on_top") => "always_on_top".to_string(),
        Some("desktop") => "desktop".to_string(),
        _ => existing.window_mode,
    };
    let position_x = input.position_x.unwrap_or(existing.position_x);
    let position_y = input.position_y.unwrap_or(existing.position_y);
    let width = input.width.unwrap_or(existing.width).max(220);
    let height = input.height.unwrap_or(existing.height).max(180);
    let opacity = input.opacity.unwrap_or(existing.opacity).clamp(55, 100);
    let font_size = input.font_size.unwrap_or(existing.font_size).clamp(11, 20);
    let is_pinned = input.is_pinned.unwrap_or(existing.is_pinned);
    let is_visible = input.is_visible.unwrap_or(existing.is_visible);
    let is_archived = input.is_archived.unwrap_or(existing.is_archived);
    let is_trashed = input.is_trashed.unwrap_or(existing.is_trashed);

    sqlx::query(
        "UPDATE notes SET title = ?, content = ?, color = ?, window_mode = ?, \
         position_x = ?, position_y = ?, width = ?, height = ?, opacity = ?, font_size = ?, \
         is_pinned = ?, is_visible = ?, is_archived = ?, is_trashed = ?, updated_at = ? \
         WHERE id = ?",
    )
    .bind(&title)
    .bind(&content)
    .bind(&color)
    .bind(&window_mode)
    .bind(position_x)
    .bind(position_y)
    .bind(width)
    .bind(height)
    .bind(opacity)
    .bind(font_size)
    .bind(is_pinned)
    .bind(is_visible)
    .bind(is_archived)
    .bind(is_trashed)
    .bind(now)
    .bind(&input.id)
    .execute(pool)
    .await?;

    get_note_by_id(pool, &input.id).await
}

pub async fn duplicate_note(pool: &SqlitePool, id: &str) -> Result<Note, sqlx::Error> {
    let orig = get_note_by_id(pool, id).await?;
    let new_id = Uuid::new_v4().to_string();
    let now = Utc::now();
    let new_title = format!("{} (Copy)", orig.title);

    sqlx::query(
        "INSERT INTO notes (id, title, content, color, window_mode, position_x, position_y, width, height, opacity, font_size, created_at, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&new_id)
    .bind(&new_title)
    .bind(&orig.content)
    .bind(&orig.color)
    .bind(&orig.window_mode)
    .bind(orig.position_x + 30)
    .bind(orig.position_y + 30)
    .bind(orig.width)
    .bind(orig.height)
    .bind(orig.opacity)
    .bind(orig.font_size)
    .bind(now)
    .bind(now)
    .execute(pool)
    .await?;

    get_note_by_id(pool, &new_id).await
}

pub async fn delete_note(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM notes WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}
