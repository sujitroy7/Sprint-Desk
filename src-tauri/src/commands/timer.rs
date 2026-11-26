use rusqlite::{params, Connection, OptionalExtension};
use tauri::State;

use crate::error::AppError;
use crate::models::{ActiveTimer, StartTimerResult, TimeEntry};
use crate::state::AppState;
use crate::util::time::now_ms;

fn fetch_active_timer(conn: &Connection) -> Result<Option<ActiveTimer>, AppError> {
    let row = conn
        .query_row(
            "SELECT te.id, te.ticket_id, te.started_at, te.ended_at, te.note, t.title, t.external_key
             FROM time_entries te
             JOIN tickets t ON t.id = te.ticket_id
             WHERE te.ended_at IS NULL",
            [],
            |r| {
                Ok(ActiveTimer {
                    entry: TimeEntry {
                        id: r.get(0)?,
                        ticket_id: r.get(1)?,
                        started_at: r.get(2)?,
                        ended_at: r.get(3)?,
                        note: r.get(4)?,
                    },
                    ticket_id: r.get(1)?,
                    ticket_title: r.get(5)?,
                    ticket_external_key: r.get(6)?,
                })
            },
        )
        .optional()?;
    Ok(row)
}

pub fn get_active_timer_impl(conn: &Connection) -> Result<Option<ActiveTimer>, AppError> {
    fetch_active_timer(conn)
}

pub fn start_timer_impl(conn: &mut Connection, ticket_id: i64) -> Result<StartTimerResult, AppError> {
    let now = now_ms();
    let tx = conn.transaction()?;

    let exists: Option<i64> = tx
        .query_row("SELECT id FROM tickets WHERE id = ?1", params![ticket_id], |r| r.get(0))
        .optional()?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Ticket {} not found", ticket_id)));
    }

    let running: Option<(i64, i64)> = tx
        .query_row(
            "SELECT id, ticket_id FROM time_entries WHERE ended_at IS NULL",
            [],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?;

    let mut previous_status: Option<String> = None;

    if let Some((running_id, running_ticket_id)) = running {
        if running_ticket_id == ticket_id {
            tx.commit()?;
            let timer = fetch_active_timer(conn)?
                .ok_or_else(|| AppError::Db("Expected an active timer after start_timer".to_string()))?;
            return Ok(StartTimerResult { timer, previous_status: None });
        }
        tx.execute("UPDATE time_entries SET ended_at = ?1 WHERE id = ?2", params![now, running_id])?;
    }

    tx.execute(
        "INSERT INTO time_entries (ticket_id, started_at, ended_at, note) VALUES (?1, ?2, NULL, NULL)",
        params![ticket_id, now],
    )?;

    let current_status: String =
        tx.query_row("SELECT status FROM tickets WHERE id = ?1", params![ticket_id], |r| r.get(0))?;
    if current_status == "Created" {
        tx.execute(
            "UPDATE tickets SET status = 'Working', updated_at = ?1 WHERE id = ?2",
            params![now, ticket_id],
        )?;
        tx.execute(
            "INSERT INTO status_history (ticket_id, from_status, to_status, changed_at) VALUES (?1, ?2, 'Working', ?3)",
            params![ticket_id, current_status, now],
        )?;
        previous_status = Some(current_status);
    }

    tx.commit()?;

    let timer = fetch_active_timer(conn)?
        .ok_or_else(|| AppError::Db("Expected an active timer after start_timer".to_string()))?;
    Ok(StartTimerResult { timer, previous_status })
}

pub fn pause_timer_impl(conn: &Connection) -> Result<(), AppError> {
    conn.execute("UPDATE time_entries SET ended_at = ?1 WHERE ended_at IS NULL", params![now_ms()])?;
    Ok(())
}

#[tauri::command]
pub fn get_active_timer(state: State<AppState>) -> Result<Option<ActiveTimer>, AppError> {
    let conn = state.db.lock().unwrap();
    get_active_timer_impl(&conn)
}

#[tauri::command]
pub fn start_timer(state: State<AppState>, ticket_id: i64) -> Result<StartTimerResult, AppError> {
    let mut conn = state.db.lock().unwrap();
    start_timer_impl(&mut conn, ticket_id)
}

#[tauri::command]
pub fn pause_timer(state: State<AppState>) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    pause_timer_impl(&conn)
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
    fn test_start_timer_on_fresh_db_creates_running_entry() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");

        let result = start_timer_impl(&mut conn, a).unwrap();
        assert_eq!(result.timer.ticket_id, a);
        assert_eq!(result.timer.entry.ended_at, None);
    }

    #[test]
    fn test_start_timer_switching_tickets_stops_previous_and_starts_new_at_same_instant() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");
        let b = make_ticket(&conn, "B");

        start_timer_impl(&mut conn, a).unwrap();
        let result_b = start_timer_impl(&mut conn, b).unwrap();

        let a_entry: (i64, Option<i64>) = conn
            .query_row("SELECT started_at, ended_at FROM time_entries WHERE ticket_id = ?1", params![a], |r| {
                Ok((r.get(0)?, r.get(1)?))
            })
            .unwrap();
        assert_eq!(a_entry.1, Some(result_b.timer.entry.started_at));

        let open_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM time_entries WHERE ended_at IS NULL", [], |r| r.get(0))
            .unwrap();
        assert_eq!(open_count, 1);

        let active = get_active_timer_impl(&conn).unwrap().unwrap();
        assert_eq!(active.ticket_id, b);
    }

    #[test]
    fn test_start_timer_on_created_ticket_auto_transitions_to_working_and_records_history() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");

        let result = start_timer_impl(&mut conn, a).unwrap();
        assert_eq!(result.previous_status, Some("Created".to_string()));

        let status: String = conn.query_row("SELECT status FROM tickets WHERE id = ?1", params![a], |r| r.get(0)).unwrap();
        assert_eq!(status, "Working");

        let history_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM status_history WHERE ticket_id = ?1", params![a], |r| r.get(0))
            .unwrap();
        assert_eq!(history_count, 2); // initial Created + auto Working
    }

    #[test]
    fn test_start_timer_on_non_created_ticket_does_not_change_status() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");
        crate::commands::tickets::set_ticket_status_impl(&conn, a, "Testing".to_string()).unwrap();

        let result = start_timer_impl(&mut conn, a).unwrap();
        assert_eq!(result.previous_status, None);

        let status: String = conn.query_row("SELECT status FROM tickets WHERE id = ?1", params![a], |r| r.get(0)).unwrap();
        assert_eq!(status, "Testing");
    }

    #[test]
    fn test_start_timer_idempotent_when_already_running_same_ticket() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");

        let first = start_timer_impl(&mut conn, a).unwrap();
        let second = start_timer_impl(&mut conn, a).unwrap();
        assert_eq!(first.timer.entry.id, second.timer.entry.id);
        assert_eq!(first.timer.entry.started_at, second.timer.entry.started_at);

        let count: i64 = conn.query_row("SELECT COUNT(*) FROM time_entries", [], |r| r.get(0)).unwrap();
        assert_eq!(count, 1);
    }

    #[test]
    fn test_pause_timer_stops_running_entry() {
        let mut conn = setup();
        let a = make_ticket(&conn, "A");
        start_timer_impl(&mut conn, a).unwrap();

        pause_timer_impl(&conn).unwrap();

        assert!(get_active_timer_impl(&conn).unwrap().is_none());
    }

    #[test]
    fn test_pause_timer_noop_when_nothing_running() {
        let conn = setup();
        pause_timer_impl(&conn).unwrap(); // must not error
        assert!(get_active_timer_impl(&conn).unwrap().is_none());
    }

    #[test]
    fn test_unique_index_rejects_two_open_entries_at_db_level() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let b = make_ticket(&conn, "B");

        conn.execute(
            "INSERT INTO time_entries (ticket_id, started_at, ended_at) VALUES (?1, 1000, NULL)",
            params![a],
        )
        .unwrap();

        let result = conn.execute(
            "INSERT INTO time_entries (ticket_id, started_at, ended_at) VALUES (?1, 2000, NULL)",
            params![b],
        );
        assert!(result.is_err());
    }
}
