use rusqlite::{params, Connection, OptionalExtension};
use tauri::State;

use crate::error::AppError;
use crate::models::{
    NewTicketInput, StatusHistoryEntry, Ticket, TicketDetail, TicketListItem, TicketStatus,
    UpdateTicketInput,
};
use crate::state::AppState;
use crate::util::time::now_ms;

const LIST_ITEM_SQL: &str = "SELECT t.id, t.external_key, t.url, t.title, t.description, t.status,
        t.created_at, t.updated_at,
        COALESCE(SUM(COALESCE(te.ended_at, ?1) - te.started_at), 0) AS lifetime_total_ms,
        SUM(CASE WHEN te.id IS NOT NULL AND te.ended_at IS NULL THEN 1 ELSE 0 END) AS running_count,
        COUNT(te.id) AS session_count,
        (SELECT COUNT(*) FROM comments c WHERE c.ticket_id = t.id) AS comment_count
    FROM tickets t
    LEFT JOIN time_entries te ON te.ticket_id = t.id
    GROUP BY t.id
    ORDER BY t.created_at DESC";

fn row_to_list_item(row: &rusqlite::Row) -> rusqlite::Result<TicketListItem> {
    let running_count: i64 = row.get(9)?;
    Ok(TicketListItem {
        id: row.get(0)?,
        external_key: row.get(1)?,
        url: row.get(2)?,
        title: row.get(3)?,
        description: row.get(4)?,
        status: row.get(5)?,
        created_at: row.get(6)?,
        updated_at: row.get(7)?,
        lifetime_total_ms: row.get(8)?,
        is_running: running_count > 0,
        session_count: row.get(10)?,
        comment_count: row.get(11)?,
    })
}

pub fn list_tickets_impl(
    conn: &Connection,
    status: Option<String>,
    search: Option<String>,
    include_released: bool,
) -> Result<Vec<TicketListItem>, AppError> {
    let mut stmt = conn.prepare(LIST_ITEM_SQL)?;
    let rows = stmt.query_map(params![now_ms()], row_to_list_item)?;
    let mut all: Vec<TicketListItem> = rows.collect::<rusqlite::Result<_>>()?;

    if let Some(status) = &status {
        all.retain(|t| &t.status == status);
    } else if !include_released {
        all.retain(|t| t.status != "Released");
    }

    if let Some(search) = search {
        let needle = search.to_lowercase();
        if !needle.is_empty() {
            all.retain(|t| {
                t.title.to_lowercase().contains(&needle)
                    || t.external_key
                        .as_deref()
                        .map(|k| k.to_lowercase().contains(&needle))
                        .unwrap_or(false)
            });
        }
    }

    Ok(all)
}

fn fetch_ticket_detail(conn: &Connection, ticket_id: i64) -> Result<TicketDetail, AppError> {
    let ticket = conn
        .query_row(
            "SELECT id, external_key, url, title, description, status, created_at, updated_at
             FROM tickets WHERE id = ?1",
            params![ticket_id],
            |r| {
                Ok(Ticket {
                    id: r.get(0)?,
                    external_key: r.get(1)?,
                    url: r.get(2)?,
                    title: r.get(3)?,
                    description: r.get(4)?,
                    status: r.get(5)?,
                    created_at: r.get(6)?,
                    updated_at: r.get(7)?,
                })
            },
        )
        .optional()?
        .ok_or_else(|| AppError::NotFound(format!("Ticket {} not found", ticket_id)))?;

    let (lifetime_total_ms, running_count): (i64, i64) = conn.query_row(
        "SELECT COALESCE(SUM(COALESCE(ended_at, ?1) - started_at), 0),
                SUM(CASE WHEN ended_at IS NULL THEN 1 ELSE 0 END)
         FROM time_entries WHERE ticket_id = ?2",
        params![now_ms(), ticket_id],
        |r| Ok((r.get(0)?, r.get::<_, Option<i64>>(1)?.unwrap_or(0))),
    )?;

    Ok(TicketDetail {
        ticket,
        lifetime_total_ms,
        is_running: running_count > 0,
    })
}

pub fn get_ticket_impl(conn: &Connection, ticket_id: i64) -> Result<TicketDetail, AppError> {
    fetch_ticket_detail(conn, ticket_id)
}

pub fn create_ticket_impl(conn: &Connection, input: NewTicketInput) -> Result<Ticket, AppError> {
    let title = input.title.trim();
    if title.is_empty() {
        return Err(AppError::InvalidInput("Title is required".to_string()));
    }
    let now = now_ms();

    conn.execute(
        "INSERT INTO tickets (external_key, url, title, description, status, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, 'Created', ?5, ?5)",
        params![input.external_key, input.url, title, input.description, now],
    )?;
    let ticket_id = conn.last_insert_rowid();

    conn.execute(
        "INSERT INTO status_history (ticket_id, from_status, to_status, changed_at) VALUES (?1, NULL, 'Created', ?2)",
        params![ticket_id, now],
    )?;

    Ok(Ticket {
        id: ticket_id,
        external_key: input.external_key,
        url: input.url,
        title: title.to_string(),
        description: input.description,
        status: "Created".to_string(),
        created_at: now,
        updated_at: now,
    })
}

pub fn update_ticket_impl(
    conn: &Connection,
    ticket_id: i64,
    input: UpdateTicketInput,
) -> Result<Ticket, AppError> {
    let title = input.title.trim();
    if title.is_empty() {
        return Err(AppError::InvalidInput("Title is required".to_string()));
    }
    let now = now_ms();

    let changed = conn.execute(
        "UPDATE tickets SET external_key = ?1, url = ?2, title = ?3, description = ?4, updated_at = ?5
         WHERE id = ?6",
        params![input.external_key, input.url, title, input.description, now, ticket_id],
    )?;
    if changed == 0 {
        return Err(AppError::NotFound(format!("Ticket {} not found", ticket_id)));
    }

    Ok(fetch_ticket_detail(conn, ticket_id)?.ticket)
}

pub fn delete_ticket_impl(conn: &Connection, ticket_id: i64) -> Result<(), AppError> {
    let changed = conn.execute("DELETE FROM tickets WHERE id = ?1", params![ticket_id])?;
    if changed == 0 {
        return Err(AppError::NotFound(format!("Ticket {} not found", ticket_id)));
    }
    Ok(())
}

pub fn set_ticket_status_impl(
    conn: &Connection,
    ticket_id: i64,
    new_status: String,
) -> Result<Ticket, AppError> {
    if TicketStatus::from_str(&new_status).is_none() {
        return Err(AppError::InvalidInput(format!("Unknown status \"{}\"", new_status)));
    }

    let current_status: Option<String> = conn
        .query_row("SELECT status FROM tickets WHERE id = ?1", params![ticket_id], |r| r.get(0))
        .optional()?;
    let current_status =
        current_status.ok_or_else(|| AppError::NotFound(format!("Ticket {} not found", ticket_id)))?;

    let now = now_ms();
    if current_status != new_status {
        conn.execute(
            "UPDATE tickets SET status = ?1, updated_at = ?2 WHERE id = ?3",
            params![new_status, now, ticket_id],
        )?;
        conn.execute(
            "INSERT INTO status_history (ticket_id, from_status, to_status, changed_at) VALUES (?1, ?2, ?3, ?4)",
            params![ticket_id, current_status, new_status, now],
        )?;
    }

    Ok(fetch_ticket_detail(conn, ticket_id)?.ticket)
}

pub fn list_status_history_impl(
    conn: &Connection,
    ticket_id: i64,
) -> Result<Vec<StatusHistoryEntry>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, ticket_id, from_status, to_status, changed_at
         FROM status_history WHERE ticket_id = ?1 ORDER BY changed_at ASC, id ASC",
    )?;
    let rows = stmt.query_map(params![ticket_id], |r| {
        Ok(StatusHistoryEntry {
            id: r.get(0)?,
            ticket_id: r.get(1)?,
            from_status: r.get(2)?,
            to_status: r.get(3)?,
            changed_at: r.get(4)?,
        })
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

#[tauri::command]
pub fn list_tickets(
    state: State<AppState>,
    status: Option<String>,
    search: Option<String>,
    include_released: bool,
) -> Result<Vec<TicketListItem>, AppError> {
    let conn = state.db.lock().unwrap();
    list_tickets_impl(&conn, status, search, include_released)
}

#[tauri::command]
pub fn get_ticket(state: State<AppState>, ticket_id: i64) -> Result<TicketDetail, AppError> {
    let conn = state.db.lock().unwrap();
    get_ticket_impl(&conn, ticket_id)
}

#[tauri::command]
pub fn create_ticket(state: State<AppState>, input: NewTicketInput) -> Result<Ticket, AppError> {
    let conn = state.db.lock().unwrap();
    create_ticket_impl(&conn, input)
}

#[tauri::command]
pub fn update_ticket(
    state: State<AppState>,
    ticket_id: i64,
    input: UpdateTicketInput,
) -> Result<Ticket, AppError> {
    let conn = state.db.lock().unwrap();
    update_ticket_impl(&conn, ticket_id, input)
}

#[tauri::command]
pub fn delete_ticket(state: State<AppState>, ticket_id: i64) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    delete_ticket_impl(&conn, ticket_id)
}

#[tauri::command]
pub fn set_ticket_status(
    state: State<AppState>,
    ticket_id: i64,
    new_status: String,
) -> Result<Ticket, AppError> {
    let conn = state.db.lock().unwrap();
    set_ticket_status_impl(&conn, ticket_id, new_status)
}

#[tauri::command]
pub fn list_status_history(
    state: State<AppState>,
    ticket_id: i64,
) -> Result<Vec<StatusHistoryEntry>, AppError> {
    let conn = state.db.lock().unwrap();
    list_status_history_impl(&conn, ticket_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::connection::open_in_memory;
    use crate::db::migrations::run_migrations;

    fn setup() -> Connection {
        let conn = open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        conn
    }

    fn new_input(title: &str) -> NewTicketInput {
        NewTicketInput {
            external_key: Some("PROJ-1".to_string()),
            url: None,
            title: title.to_string(),
            description: None,
        }
    }

    #[test]
    fn test_create_ticket_requires_title() {
        let conn = setup();
        let result = create_ticket_impl(&conn, new_input("   "));
        assert!(matches!(result, Err(AppError::InvalidInput(_))));
    }

    #[test]
    fn test_create_ticket_starts_as_created_with_history() {
        let conn = setup();
        let ticket = create_ticket_impl(&conn, new_input("Fix bug")).unwrap();
        assert_eq!(ticket.status, "Created");

        let history = list_status_history_impl(&conn, ticket.id).unwrap();
        assert_eq!(history.len(), 1);
        assert_eq!(history[0].from_status, None);
        assert_eq!(history[0].to_status, "Created");
    }

    #[test]
    fn test_set_ticket_status_through_all_eight_records_eight_history_rows() {
        let conn = setup();
        let ticket = create_ticket_impl(&conn, new_input("Fix bug")).unwrap();

        let statuses = [
            "Working",
            "Development Done",
            "PR Raised",
            "Merged",
            "Testing",
            "Prod PR Raised",
            "Released",
        ];
        for s in statuses {
            set_ticket_status_impl(&conn, ticket.id, s.to_string()).unwrap();
        }

        let history = list_status_history_impl(&conn, ticket.id).unwrap();
        // 1 (Created at insert) + 7 explicit transitions = 8
        assert_eq!(history.len(), 8);
    }

    #[test]
    fn test_set_ticket_status_backwards_transition_recorded() {
        let conn = setup();
        let ticket = create_ticket_impl(&conn, new_input("Fix bug")).unwrap();
        set_ticket_status_impl(&conn, ticket.id, "Testing".to_string()).unwrap();
        let updated = set_ticket_status_impl(&conn, ticket.id, "Working".to_string()).unwrap();
        assert_eq!(updated.status, "Working");

        let history = list_status_history_impl(&conn, ticket.id).unwrap();
        let last = history.last().unwrap();
        assert_eq!(last.from_status.as_deref(), Some("Testing"));
        assert_eq!(last.to_status, "Working");
    }

    #[test]
    fn test_set_ticket_status_rejects_unknown_status() {
        let conn = setup();
        let ticket = create_ticket_impl(&conn, new_input("Fix bug")).unwrap();
        let result = set_ticket_status_impl(&conn, ticket.id, "Not A Status".to_string());
        assert!(matches!(result, Err(AppError::InvalidInput(_))));
    }

    #[test]
    fn test_delete_ticket_cascades_to_comments_and_history() {
        let conn = setup();
        let ticket = create_ticket_impl(&conn, new_input("Fix bug")).unwrap();
        conn.execute(
            "INSERT INTO comments (ticket_id, body, created_at, updated_at) VALUES (?1, 'note', 0, 0)",
            params![ticket.id],
        )
        .unwrap();

        delete_ticket_impl(&conn, ticket.id).unwrap();

        let comment_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM comments", [], |r| r.get(0))
            .unwrap();
        assert_eq!(comment_count, 0);
        let history_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM status_history", [], |r| r.get(0))
            .unwrap();
        assert_eq!(history_count, 0);
    }

    #[test]
    fn test_list_tickets_hides_released_by_default() {
        let conn = setup();
        let t1 = create_ticket_impl(&conn, new_input("Active")).unwrap();
        let t2 = create_ticket_impl(&conn, new_input("Done")).unwrap();
        set_ticket_status_impl(&conn, t2.id, "Released".to_string()).unwrap();

        let visible = list_tickets_impl(&conn, None, None, false).unwrap();
        assert_eq!(visible.len(), 1);
        assert_eq!(visible[0].id, t1.id);

        let all = list_tickets_impl(&conn, None, None, true).unwrap();
        assert_eq!(all.len(), 2);
    }

    #[test]
    fn test_list_tickets_search_matches_title_or_key() {
        let conn = setup();
        create_ticket_impl(&conn, new_input("Fix login bug")).unwrap();
        create_ticket_impl(
            &conn,
            NewTicketInput {
                external_key: Some("PROJ-42".to_string()),
                url: None,
                title: "Something else".to_string(),
                description: None,
            },
        )
        .unwrap();

        let by_title = list_tickets_impl(&conn, None, Some("login".to_string()), false).unwrap();
        assert_eq!(by_title.len(), 1);

        let by_key = list_tickets_impl(&conn, None, Some("proj-42".to_string()), false).unwrap();
        assert_eq!(by_key.len(), 1);
    }
}
