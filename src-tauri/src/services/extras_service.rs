use crate::models::extras::{
    ChecklistItem, ChecklistTaskWithNote, CreateChecklistItemInput, CreateReminderInput, Reminder,
    Tag, UpdateChecklistItemInput,
};
use chrono::{Duration, Utc};
use sqlx::SqlitePool;
use uuid::Uuid;

// ========================
// CHECKLIST ITEMS
// ========================

pub async fn list_checklist_items(
    pool: &SqlitePool,
    note_id: &str,
) -> Result<Vec<ChecklistItem>, sqlx::Error> {
    sqlx::query_as::<_, ChecklistItem>(
        "SELECT id, note_id, label, is_completed, sort_order, priority, due_at, estimated_minutes, created_at, updated_at \
         FROM checklist_items WHERE note_id = ? ORDER BY sort_order ASC, created_at ASC",
    )
    .bind(note_id)
    .fetch_all(pool)
    .await
}

pub async fn list_all_tasks(pool: &SqlitePool) -> Result<Vec<ChecklistTaskWithNote>, sqlx::Error> {
    sqlx::query_as::<_, ChecklistTaskWithNote>(
        "SELECT c.id, c.note_id, n.title AS note_title, n.color AS note_color, \
         c.label, c.is_completed, c.sort_order, c.priority, c.due_at, c.created_at, c.updated_at \
         FROM checklist_items c \
         INNER JOIN notes n ON n.id = c.note_id \
         WHERE n.is_trashed = 0 AND n.is_archived = 0 \
         ORDER BY c.is_completed ASC, (c.due_at IS NULL) ASC, c.due_at ASC, \
         CASE c.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, \
         c.created_at DESC",
    )
    .fetch_all(pool)
    .await
}

pub async fn add_checklist_item(
    pool: &SqlitePool,
    input: CreateChecklistItemInput,
) -> Result<ChecklistItem, sqlx::Error> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now();
    let priority = match input.priority.as_deref() {
        Some("low" | "medium" | "high" | "urgent") => input.priority.unwrap(),
        _ => "medium".to_string(),
    };

    let next_order: i32 = sqlx::query_scalar::<_, Option<i32>>(
        "SELECT MAX(sort_order) FROM checklist_items WHERE note_id = ?",
    )
    .bind(&input.note_id)
    .fetch_one(pool)
    .await?
    .unwrap_or(-1)
        + 1;

    sqlx::query(
        "INSERT INTO checklist_items (id, note_id, label, sort_order, priority, due_at, created_at, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&input.note_id)
    .bind(input.label.trim())
    .bind(next_order)
    .bind(&priority)
    .bind(input.due_at)
    .bind(now)
    .bind(now)
    .execute(pool)
    .await?;

    sqlx::query_as::<_, ChecklistItem>(
        "SELECT id, note_id, label, is_completed, sort_order, priority, due_at, estimated_minutes, created_at, updated_at \
         FROM checklist_items WHERE id = ?",
    )
    .bind(&id)
    .fetch_one(pool)
    .await
}

pub async fn update_checklist_item(
    pool: &SqlitePool,
    input: UpdateChecklistItemInput,
) -> Result<ChecklistItem, sqlx::Error> {
    let existing = sqlx::query_as::<_, ChecklistItem>(
        "SELECT id, note_id, label, is_completed, sort_order, priority, due_at, estimated_minutes, created_at, updated_at \
         FROM checklist_items WHERE id = ?",
    )
    .bind(&input.id)
    .fetch_one(pool)
    .await?;

    let now = Utc::now();
    let label = input.label.unwrap_or(existing.label);
    let is_completed = input.is_completed.unwrap_or(existing.is_completed);
    let priority = match input.priority.as_deref() {
        Some("low" | "medium" | "high" | "urgent") => input.priority.unwrap(),
        _ => existing.priority,
    };
    let due_at = if input.clear_due_at.unwrap_or(false) {
        None
    } else {
        input.due_at.or(existing.due_at)
    };

    sqlx::query(
        "UPDATE checklist_items SET label = ?, is_completed = ?, priority = ?, due_at = ?, updated_at = ? WHERE id = ?",
    )
    .bind(&label)
    .bind(is_completed)
    .bind(&priority)
    .bind(due_at)
    .bind(now)
    .bind(&input.id)
    .execute(pool)
    .await?;

    sqlx::query_as::<_, ChecklistItem>(
        "SELECT id, note_id, label, is_completed, sort_order, priority, due_at, estimated_minutes, created_at, updated_at \
         FROM checklist_items WHERE id = ?",
    )
    .bind(&input.id)
    .fetch_one(pool)
    .await
}

pub async fn delete_checklist_item(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM checklist_items WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn reorder_checklist_items(
    pool: &SqlitePool,
    item_ids: Vec<String>,
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    for (idx, item_id) in item_ids.iter().enumerate() {
        sqlx::query("UPDATE checklist_items SET sort_order = ? WHERE id = ?")
            .bind(idx as i32)
            .bind(item_id)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    Ok(())
}

// ========================
// TAGS
// ========================

pub async fn list_tags(pool: &SqlitePool) -> Result<Vec<Tag>, sqlx::Error> {
    sqlx::query_as::<_, Tag>("SELECT id, name, color, created_at FROM tags ORDER BY name ASC")
        .fetch_all(pool)
        .await
}

pub async fn list_note_tags(pool: &SqlitePool, note_id: &str) -> Result<Vec<Tag>, sqlx::Error> {
    sqlx::query_as::<_, Tag>(
        "SELECT t.id, t.name, t.color, t.created_at FROM tags t \
         INNER JOIN note_tags nt ON nt.tag_id = t.id \
         WHERE nt.note_id = ? ORDER BY t.name ASC",
    )
    .bind(note_id)
    .fetch_all(pool)
    .await
}

pub async fn add_tag_to_note(
    pool: &SqlitePool,
    note_id: &str,
    tag_name: &str,
    color: Option<String>,
) -> Result<Tag, sqlx::Error> {
    let clean = tag_name.trim().trim_start_matches('#').to_lowercase();
    let existing = sqlx::query_as::<_, Tag>("SELECT id, name, color, created_at FROM tags WHERE name = ?")
        .bind(&clean)
        .fetch_optional(pool)
        .await?;

    let tag = match existing {
        Some(t) => t,
        None => {
            let id = Uuid::new_v4().to_string();
            let now = Utc::now();
            let c = color.unwrap_or_else(|| "slate".to_string());
            sqlx::query("INSERT INTO tags (id, name, color, created_at) VALUES (?, ?, ?, ?)")
                .bind(&id)
                .bind(&clean)
                .bind(&c)
                .bind(now)
                .execute(pool)
                .await?;
            Tag {
                id,
                name: clean,
                color: c,
                created_at: now,
            }
        }
    };

    sqlx::query("INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)")
        .bind(note_id)
        .bind(&tag.id)
        .execute(pool)
        .await?;

    Ok(tag)
}

pub async fn remove_tag_from_note(
    pool: &SqlitePool,
    note_id: &str,
    tag_id: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?")
        .bind(note_id)
        .bind(tag_id)
        .execute(pool)
        .await?;
    Ok(())
}

// ========================
// REMINDERS
// ========================

pub async fn list_reminders(pool: &SqlitePool) -> Result<Vec<Reminder>, sqlx::Error> {
    sqlx::query_as::<_, Reminder>(
        "SELECT r.id, r.note_id, n.title AS note_title, r.remind_at_utc, r.repeat_rule, \
         r.snoozed_until_utc, r.is_completed, r.created_at, r.updated_at \
         FROM reminders r \
         INNER JOIN notes n ON n.id = r.note_id \
         WHERE n.is_trashed = 0 \
         ORDER BY r.is_completed ASC, COALESCE(r.snoozed_until_utc, r.remind_at_utc) ASC",
    )
    .fetch_all(pool)
    .await
}

pub async fn create_reminder(
    pool: &SqlitePool,
    input: CreateReminderInput,
) -> Result<Reminder, sqlx::Error> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now();
    sqlx::query(
        "INSERT INTO reminders (id, note_id, remind_at_utc, repeat_rule, created_at, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&input.note_id)
    .bind(input.remind_at_utc)
    .bind(input.repeat_rule)
    .bind(now)
    .bind(now)
    .execute(pool)
    .await?;

    sqlx::query_as::<_, Reminder>(
        "SELECT r.id, r.note_id, n.title AS note_title, r.remind_at_utc, r.repeat_rule, \
         r.snoozed_until_utc, r.is_completed, r.created_at, r.updated_at \
         FROM reminders r INNER JOIN notes n ON n.id = r.note_id WHERE r.id = ?",
    )
    .bind(&id)
    .fetch_one(pool)
    .await
}

pub async fn snooze_reminder(
    pool: &SqlitePool,
    id: &str,
    minutes: i64,
) -> Result<(), sqlx::Error> {
    let until = Utc::now() + Duration::minutes(minutes.max(1));
    sqlx::query("UPDATE reminders SET snoozed_until_utc = ?, updated_at = ? WHERE id = ?")
        .bind(until)
        .bind(Utc::now())
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn complete_reminder(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    let existing = sqlx::query_as::<_, Reminder>(
        "SELECT r.id, r.note_id, n.title AS note_title, r.remind_at_utc, r.repeat_rule, \
         r.snoozed_until_utc, r.is_completed, r.created_at, r.updated_at \
         FROM reminders r INNER JOIN notes n ON n.id = r.note_id WHERE r.id = ?",
    )
    .bind(id)
    .fetch_one(pool)
    .await?;

    let now = Utc::now();
    if let Some(rule) = existing.repeat_rule.as_deref() {
        let next_time = match rule {
            "daily" => Some(existing.remind_at_utc + Duration::days(1)),
            "weekly" => Some(existing.remind_at_utc + Duration::weeks(1)),
            "monthly" => Some(existing.remind_at_utc + Duration::days(30)),
            _ => None,
        };
        if let Some(next_dt) = next_time {
            sqlx::query(
                "UPDATE reminders SET remind_at_utc = ?, snoozed_until_utc = NULL, updated_at = ? WHERE id = ?",
            )
            .bind(next_dt)
            .bind(now)
            .bind(id)
            .execute(pool)
            .await?;
            return Ok(());
        }
    }

    sqlx::query("UPDATE reminders SET is_completed = 1, updated_at = ? WHERE id = ?")
        .bind(now)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn delete_reminder(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM reminders WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn fetch_due_reminders(pool: &SqlitePool) -> Result<Vec<Reminder>, sqlx::Error> {
    let now = Utc::now();
    sqlx::query_as::<_, Reminder>(
        "SELECT r.id, r.note_id, n.title AS note_title, r.remind_at_utc, r.repeat_rule, \
         r.snoozed_until_utc, r.is_completed, r.created_at, r.updated_at \
         FROM reminders r \
         INNER JOIN notes n ON n.id = r.note_id \
         WHERE r.is_completed = 0 AND n.is_trashed = 0 \
           AND COALESCE(r.snoozed_until_utc, r.remind_at_utc) <= ?",
    )
    .bind(now)
    .fetch_all(pool)
    .await
}
