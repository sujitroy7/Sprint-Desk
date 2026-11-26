use rusqlite::{params, Connection};

use crate::error::AppError;
use crate::util::time::fmt_local;

/// Checks whether [started_at, ended_at) (half-open; ended_at = None means
/// still running / unbounded) overlaps any OTHER time_entries row. Adjacent,
/// back-to-back sessions (a.ended_at == b.started_at) are explicitly allowed.
pub fn validate_no_overlap(
    conn: &Connection,
    exclude_entry_id: Option<i64>,
    started_at: i64,
    ended_at: Option<i64>,
) -> Result<(), AppError> {
    let effective_end = ended_at.unwrap_or(i64::MAX);

    let mut stmt = conn.prepare(
        "SELECT te.started_at, te.ended_at, t.title
         FROM time_entries te
         JOIN tickets t ON t.id = te.ticket_id
         WHERE te.id != ?1",
    )?;

    let rows = stmt.query_map(params![exclude_entry_id.unwrap_or(-1)], |r| {
        Ok((
            r.get::<_, i64>(0)?,
            r.get::<_, Option<i64>>(1)?,
            r.get::<_, String>(2)?,
        ))
    })?;

    for row in rows {
        let (other_start, other_end, other_title) = row?;
        let other_effective_end = other_end.unwrap_or(i64::MAX);

        if started_at < other_effective_end && other_start < effective_end {
            return Err(AppError::OverlappingSession(format!(
                "Overlaps with an existing session on \"{}\" ({} \u{2013} {})",
                other_title,
                fmt_local(other_start),
                other_end
                    .map(fmt_local)
                    .unwrap_or_else(|| "still running".to_string()),
            )));
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::connection::open_in_memory;
    use crate::db::migrations::run_migrations;

    fn setup() -> Connection {
        let conn = open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        conn.execute(
            "INSERT INTO tickets (id, title, status, created_at, updated_at) VALUES (1, 'Ticket A', 'Created', 0, 0)",
            [],
        )
        .unwrap();
        conn
    }

    fn insert_entry(conn: &Connection, started_at: i64, ended_at: Option<i64>) -> i64 {
        conn.execute(
            "INSERT INTO time_entries (ticket_id, started_at, ended_at) VALUES (1, ?1, ?2)",
            params![started_at, ended_at],
        )
        .unwrap();
        conn.last_insert_rowid()
    }

    #[test]
    fn test_overlap_detects_identical_range() {
        let conn = setup();
        insert_entry(&conn, 1000, Some(2000));
        assert!(validate_no_overlap(&conn, None, 1000, Some(2000)).is_err());
    }

    #[test]
    fn test_overlap_detects_partial_overlap_left() {
        let conn = setup();
        insert_entry(&conn, 1000, Some(2000));
        assert!(validate_no_overlap(&conn, None, 500, Some(1500)).is_err());
    }

    #[test]
    fn test_overlap_detects_partial_overlap_right() {
        let conn = setup();
        insert_entry(&conn, 1000, Some(2000));
        assert!(validate_no_overlap(&conn, None, 1500, Some(2500)).is_err());
    }

    #[test]
    fn test_overlap_detects_containment() {
        let conn = setup();
        insert_entry(&conn, 1000, Some(3000));
        assert!(validate_no_overlap(&conn, None, 1500, Some(2000)).is_err());
    }

    #[test]
    fn test_overlap_allows_adjacent_back_to_back() {
        let conn = setup();
        insert_entry(&conn, 1000, Some(2000));
        assert!(validate_no_overlap(&conn, None, 2000, Some(3000)).is_ok());
        assert!(validate_no_overlap(&conn, None, 0, Some(1000)).is_ok());
    }

    #[test]
    fn test_overlap_excludes_self_when_editing() {
        let conn = setup();
        let id = insert_entry(&conn, 1000, Some(2000));
        assert!(validate_no_overlap(&conn, Some(id), 1000, Some(2000)).is_ok());
    }

    #[test]
    fn test_overlap_treats_open_entry_as_unbounded() {
        let conn = setup();
        insert_entry(&conn, 1000, None); // still running
        assert!(validate_no_overlap(&conn, None, 5000, Some(6000)).is_err());
    }
}
