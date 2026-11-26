use rusqlite::{params, Connection, OptionalExtension};
use tauri::State;

use crate::error::AppError;
use crate::models::Comment;
use crate::state::AppState;
use crate::util::time::now_ms;

fn row_to_comment(row: &rusqlite::Row) -> rusqlite::Result<Comment> {
    Ok(Comment {
        id: row.get(0)?,
        ticket_id: row.get(1)?,
        body: row.get(2)?,
        created_at: row.get(3)?,
        updated_at: row.get(4)?,
    })
}

pub fn list_comments_impl(conn: &Connection, ticket_id: i64) -> Result<Vec<Comment>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, ticket_id, body, created_at, updated_at FROM comments
         WHERE ticket_id = ?1 ORDER BY created_at ASC, id ASC",
    )?;
    let rows = stmt.query_map(params![ticket_id], row_to_comment)?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

pub fn create_comment_impl(conn: &Connection, ticket_id: i64, body: String) -> Result<Comment, AppError> {
    let body = body.trim();
    if body.is_empty() {
        return Err(AppError::InvalidInput("Comment cannot be empty".to_string()));
    }
    let now = now_ms();
    conn.execute(
        "INSERT INTO comments (ticket_id, body, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)",
        params![ticket_id, body, now],
    )?;
    let id = conn.last_insert_rowid();
    Ok(Comment { id, ticket_id, body: body.to_string(), created_at: now, updated_at: now })
}

pub fn update_comment_impl(conn: &Connection, comment_id: i64, body: String) -> Result<Comment, AppError> {
    let body = body.trim();
    if body.is_empty() {
        return Err(AppError::InvalidInput("Comment cannot be empty".to_string()));
    }
    let now = now_ms();
    let changed = conn.execute(
        "UPDATE comments SET body = ?1, updated_at = ?2 WHERE id = ?3",
        params![body, now, comment_id],
    )?;
    if changed == 0 {
        return Err(AppError::NotFound(format!("Comment {} not found", comment_id)));
    }

    conn.query_row(
        "SELECT id, ticket_id, body, created_at, updated_at FROM comments WHERE id = ?1",
        params![comment_id],
        row_to_comment,
    )
    .optional()?
    .ok_or_else(|| AppError::NotFound(format!("Comment {} not found", comment_id)))
}

pub fn delete_comment_impl(conn: &Connection, comment_id: i64) -> Result<(), AppError> {
    let changed = conn.execute("DELETE FROM comments WHERE id = ?1", params![comment_id])?;
    if changed == 0 {
        return Err(AppError::NotFound(format!("Comment {} not found", comment_id)));
    }
    Ok(())
}

#[tauri::command]
pub fn list_comments(state: State<AppState>, ticket_id: i64) -> Result<Vec<Comment>, AppError> {
    let conn = state.db.lock().unwrap();
    list_comments_impl(&conn, ticket_id)
}

#[tauri::command]
pub fn create_comment(state: State<AppState>, ticket_id: i64, body: String) -> Result<Comment, AppError> {
    let conn = state.db.lock().unwrap();
    create_comment_impl(&conn, ticket_id, body)
}

#[tauri::command]
pub fn update_comment(state: State<AppState>, comment_id: i64, body: String) -> Result<Comment, AppError> {
    let conn = state.db.lock().unwrap();
    update_comment_impl(&conn, comment_id, body)
}

#[tauri::command]
pub fn delete_comment(state: State<AppState>, comment_id: i64) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    delete_comment_impl(&conn, comment_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::tickets::create_ticket_impl;
    use crate::db::connection::open_in_memory;
    use crate::db::migrations::run_migrations;
    use crate::models::NewTicketInput;

    fn setup() -> (Connection, i64) {
        let conn = open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        let ticket_id = create_ticket_impl(
            &conn,
            NewTicketInput { external_key: None, url: None, title: "A".to_string(), description: None },
        )
        .unwrap()
        .id;
        (conn, ticket_id)
    }

    #[test]
    fn test_create_list_update_delete_comment_roundtrip() {
        let (conn, ticket_id) = setup();
        let c1 = create_comment_impl(&conn, ticket_id, "first".to_string()).unwrap();
        let c2 = create_comment_impl(&conn, ticket_id, "second".to_string()).unwrap();

        let list = list_comments_impl(&conn, ticket_id).unwrap();
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].id, c1.id);
        assert_eq!(list[1].id, c2.id);

        let updated = update_comment_impl(&conn, c1.id, "edited".to_string()).unwrap();
        assert_eq!(updated.body, "edited");

        delete_comment_impl(&conn, c2.id).unwrap();
        let list = list_comments_impl(&conn, ticket_id).unwrap();
        assert_eq!(list.len(), 1);
    }

    #[test]
    fn test_create_comment_rejects_empty_body() {
        let (conn, ticket_id) = setup();
        let result = create_comment_impl(&conn, ticket_id, "   ".to_string());
        assert!(matches!(result, Err(AppError::InvalidInput(_))));
    }
}
