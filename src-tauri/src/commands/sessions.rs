use rusqlite::{params, Connection, OptionalExtension};
use tauri::State;

use crate::error::AppError;
use crate::models::TimeEntry;
use crate::state::AppState;
use crate::util::overlap::validate_no_overlap;

fn row_to_entry(row: &rusqlite::Row) -> rusqlite::Result<TimeEntry> {
    Ok(TimeEntry {
        id: row.get(0)?,
        ticket_id: row.get(1)?,
        started_at: row.get(2)?,
        ended_at: row.get(3)?,
        note: row.get(4)?,
    })
}

pub fn list_sessions_for_ticket_impl(
    conn: &Connection,
    ticket_id: i64,
) -> Result<Vec<TimeEntry>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, ticket_id, started_at, ended_at, note FROM time_entries
         WHERE ticket_id = ?1 ORDER BY started_at ASC",
    )?;
    let rows = stmt.query_map(params![ticket_id], row_to_entry)?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn fetch_entry(conn: &Connection, entry_id: i64) -> Result<TimeEntry, AppError> {
    conn.query_row(
        "SELECT id, ticket_id, started_at, ended_at, note FROM time_entries WHERE id = ?1",
        params![entry_id],
        row_to_entry,
    )
    .optional()?
    .ok_or_else(|| AppError::NotFound(format!("Session {} not found", entry_id)))
}

pub fn create_manual_session_impl(
    conn: &Connection,
    ticket_id: i64,
    started_at: i64,
    ended_at: i64,
    note: Option<String>,
) -> Result<TimeEntry, AppError> {
    if ended_at <= started_at {
        return Err(AppError::InvalidInput("End time must be after start time".to_string()));
    }

    let ticket_exists: Option<i64> = conn
        .query_row("SELECT id FROM tickets WHERE id = ?1", params![ticket_id], |r| r.get(0))
        .optional()?;
    if ticket_exists.is_none() {
        return Err(AppError::NotFound(format!("Ticket {} not found", ticket_id)));
    }

    validate_no_overlap(conn, None, started_at, Some(ended_at))?;

    conn.execute(
        "INSERT INTO time_entries (ticket_id, started_at, ended_at, note) VALUES (?1, ?2, ?3, ?4)",
        params![ticket_id, started_at, ended_at, note],
    )?;
    let id = conn.last_insert_rowid();

    Ok(TimeEntry { id, ticket_id, started_at, ended_at: Some(ended_at), note })
}

pub fn update_session_impl(
    conn: &Connection,
    entry_id: i64,
    started_at: i64,
    ended_at: Option<i64>,
) -> Result<TimeEntry, AppError> {
    let existing = fetch_entry(conn, entry_id)?;

    if let Some(end) = ended_at {
        if end <= started_at {
            return Err(AppError::InvalidInput("End time must be after start time".to_string()));
        }
    } else {
        let other_open: Option<i64> = conn
            .query_row(
                "SELECT id FROM time_entries WHERE ended_at IS NULL AND id != ?1",
                params![entry_id],
                |r| r.get(0),
            )
            .optional()?;
        if other_open.is_some() {
            return Err(AppError::AnotherSessionRunning(
                "Another session is already running - stop it before making this one open-ended".to_string(),
            ));
        }
    }

    validate_no_overlap(conn, Some(entry_id), started_at, ended_at)?;

    conn.execute(
        "UPDATE time_entries SET started_at = ?1, ended_at = ?2 WHERE id = ?3",
        params![started_at, ended_at, entry_id],
    )?;

    Ok(TimeEntry { id: entry_id, ticket_id: existing.ticket_id, started_at, ended_at, note: existing.note })
}

pub fn delete_session_impl(conn: &Connection, entry_id: i64) -> Result<(), AppError> {
    let changed = conn.execute("DELETE FROM time_entries WHERE id = ?1", params![entry_id])?;
    if changed == 0 {
        return Err(AppError::NotFound(format!("Session {} not found", entry_id)));
    }
    Ok(())
}

#[tauri::command]
pub fn list_sessions_for_ticket(state: State<AppState>, ticket_id: i64) -> Result<Vec<TimeEntry>, AppError> {
    let conn = state.db.lock().unwrap();
    list_sessions_for_ticket_impl(&conn, ticket_id)
}

#[tauri::command]
pub fn create_manual_session(
    state: State<AppState>,
    ticket_id: i64,
    started_at: i64,
    ended_at: i64,
    note: Option<String>,
) -> Result<TimeEntry, AppError> {
    let conn = state.db.lock().unwrap();
    create_manual_session_impl(&conn, ticket_id, started_at, ended_at, note)
}

#[tauri::command]
pub fn update_session(
    state: State<AppState>,
    entry_id: i64,
    started_at: i64,
    ended_at: Option<i64>,
) -> Result<TimeEntry, AppError> {
    let conn = state.db.lock().unwrap();
    update_session_impl(&conn, entry_id, started_at, ended_at)
}

#[tauri::command]
pub fn delete_session(state: State<AppState>, entry_id: i64) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    delete_session_impl(&conn, entry_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::tickets::create_ticket_impl;
    use crate::db::connection::open_in_memory;
    use crate::db::migrations::run_migrations;
    use crate::models::NewTicketInput;

    fn setup() -> Connection {
        let conn = open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        conn
    }

    fn make_ticket(conn: &Connection, title: &str) -> i64 {
        create_ticket_impl(
            conn,
            NewTicketInput { external_key: None, url: None, title: title.to_string(), description: None },
        )
        .unwrap()
        .id
    }

    #[test]
    fn test_create_manual_session_rejects_overlap_with_clear_message() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        create_manual_session_impl(&conn, a, 1000, 2000, None).unwrap();

        let result = create_manual_session_impl(&conn, a, 1500, 2500, None);
        match result {
            Err(AppError::OverlappingSession(msg)) => assert!(msg.contains("Overlaps")),
            other => panic!("expected OverlappingSession, got {:?}", other),
        }
    }

    #[test]
    fn test_create_manual_session_accepts_adjacent_non_overlapping() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        create_manual_session_impl(&conn, a, 1000, 2000, None).unwrap();
        let second = create_manual_session_impl(&conn, a, 2000, 3000, None);
        assert!(second.is_ok());
    }

    #[test]
    fn test_update_session_rejects_overlap_excluding_itself() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let entry = create_manual_session_impl(&conn, a, 1000, 2000, None).unwrap();
        create_manual_session_impl(&conn, a, 3000, 4000, None).unwrap();

        // moving entry to overlap the second one should fail
        let result = update_session_impl(&conn, entry.id, 3500, Some(4500));
        assert!(matches!(result, Err(AppError::OverlappingSession(_))));

        // but updating it to its own unchanged range must succeed (self-exclusion)
        let result2 = update_session_impl(&conn, entry.id, 1000, Some(2000));
        assert!(result2.is_ok());
    }

    #[test]
    fn test_update_session_to_open_ended_rejected_if_another_open_entry_exists() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");
        let closed = create_manual_session_impl(&conn, a, 1000, 2000, None).unwrap();

        crate::commands::timer::start_timer_impl(&mut conn, a).unwrap(); // creates an open entry

        let result = update_session_impl(&conn, closed.id, 1000, None);
        assert!(matches!(result, Err(AppError::AnotherSessionRunning(_))));
    }

    #[test]
    fn test_delete_session_removes_row() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let entry = create_manual_session_impl(&conn, a, 1000, 2000, None).unwrap();

        delete_session_impl(&conn, entry.id).unwrap();

        let count: i64 = conn.query_row("SELECT COUNT(*) FROM time_entries", [], |r| r.get(0)).unwrap();
        assert_eq!(count, 0);
    }
}
