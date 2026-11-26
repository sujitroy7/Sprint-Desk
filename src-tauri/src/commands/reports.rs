use std::collections::HashMap;

use rusqlite::{params, Connection};
use tauri::State;

use crate::error::AppError;
use crate::models::{
    DailyReport, DailyReportRow, DayBreakdownRow, DayTotal, SessionView, WeeklyReport,
    WeeklyTicketTotal,
};
use crate::state::AppState;
use crate::util::time::{
    clip_to_window, format_local_date, local_day_bounds_ms, monday_of_week, now_ms,
    parse_local_date, split_duration_by_local_day,
};

struct RawEntry {
    id: i64,
    ticket_id: i64,
    started_at: i64,
    ended_at: Option<i64>,
    title: String,
    external_key: Option<String>,
    status: String,
}

fn fetch_entries_overlapping_window(
    conn: &Connection,
    window_start: i64,
    window_end: i64,
) -> Result<Vec<RawEntry>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT te.id, te.ticket_id, te.started_at, te.ended_at, t.title, t.external_key, t.status
         FROM time_entries te
         JOIN tickets t ON t.id = te.ticket_id
         WHERE te.started_at < ?1 AND (te.ended_at IS NULL OR te.ended_at > ?2)
         ORDER BY te.ticket_id, te.started_at",
    )?;
    let rows = stmt.query_map(params![window_end, window_start], |r| {
        Ok(RawEntry {
            id: r.get(0)?,
            ticket_id: r.get(1)?,
            started_at: r.get(2)?,
            ended_at: r.get(3)?,
            title: r.get(4)?,
            external_key: r.get(5)?,
            status: r.get(6)?,
        })
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn lifetime_total_for_ticket(conn: &Connection, ticket_id: i64) -> Result<i64, AppError> {
    let total: i64 = conn.query_row(
        "SELECT COALESCE(SUM(COALESCE(ended_at, ?1) - started_at), 0) FROM time_entries WHERE ticket_id = ?2",
        params![now_ms(), ticket_id],
        |r| r.get(0),
    )?;
    Ok(total)
}

fn compute_day_report(conn: &Connection, day: chrono::NaiveDate) -> Result<DailyReport, AppError> {
    let (window_start, window_end) = local_day_bounds_ms(day);
    let now = now_ms();
    let entries = fetch_entries_overlapping_window(conn, window_start, window_end)?;

    let mut by_ticket: Vec<i64> = Vec::new();
    let mut sessions_by_ticket: HashMap<i64, Vec<SessionView>> = HashMap::new();
    let mut meta_by_ticket: HashMap<i64, (Option<String>, String, String)> = HashMap::new();

    for e in entries {
        let effective_end = e.ended_at.unwrap_or(now);
        let duration = clip_to_window(e.started_at, effective_end, window_start, window_end);
        if duration <= 0 {
            continue;
        }

        let clipped_start = e.started_at.max(window_start);
        let clipped_end = if e.ended_at.is_none() {
            None
        } else {
            Some(effective_end.min(window_end))
        };

        sessions_by_ticket.entry(e.ticket_id).or_insert_with(|| {
            by_ticket.push(e.ticket_id);
            Vec::new()
        }).push(SessionView {
            id: e.id,
            started_at: clipped_start,
            ended_at: clipped_end,
            duration_ms: duration,
        });
        meta_by_ticket
            .entry(e.ticket_id)
            .or_insert((e.external_key, e.title, e.status));
    }

    let mut rows = Vec::new();
    let mut day_total_ms = 0i64;
    for ticket_id in by_ticket {
        let sessions = sessions_by_ticket.remove(&ticket_id).unwrap_or_default();
        let (external_key, title, status) = meta_by_ticket.remove(&ticket_id).unwrap();
        let day_ticket_total: i64 = sessions.iter().map(|s| s.duration_ms).sum();
        day_total_ms += day_ticket_total;
        let lifetime_total_ms = lifetime_total_for_ticket(conn, ticket_id)?;

        rows.push(DailyReportRow {
            ticket_id,
            external_key,
            title,
            status,
            day_total_ms: day_ticket_total,
            lifetime_total_ms,
            session_count: sessions.len() as i64,
            sessions,
        });
    }

    Ok(DailyReport { date: format_local_date(day), day_total_ms, rows })
}

pub fn get_daily_report_impl(conn: &Connection, date: &str) -> Result<DailyReport, AppError> {
    let day = parse_local_date(date)
        .map_err(|_| AppError::InvalidInput(format!("Invalid date \"{}\", expected YYYY-MM-DD", date)))?;
    compute_day_report(conn, day)
}

pub fn get_weekly_report_impl(conn: &Connection, week_start_date: &str) -> Result<WeeklyReport, AppError> {
    let requested = parse_local_date(week_start_date).map_err(|_| {
        AppError::InvalidInput(format!("Invalid date \"{}\", expected YYYY-MM-DD", week_start_date))
    })?;
    let monday = monday_of_week(requested);

    let mut days = Vec::with_capacity(7);
    let mut ticket_totals: HashMap<i64, WeeklyTicketTotal> = HashMap::new();

    for offset in 0..7 {
        let day = monday + chrono::Duration::days(offset);
        let report = compute_day_report(conn, day)?;
        days.push(DayTotal { date: report.date.clone(), total_ms: report.day_total_ms });

        for row in report.rows {
            let entry = ticket_totals.entry(row.ticket_id).or_insert(WeeklyTicketTotal {
                ticket_id: row.ticket_id,
                external_key: row.external_key.clone(),
                title: row.title.clone(),
                total_ms: 0,
            });
            entry.total_ms += row.day_total_ms;
        }
    }

    let mut tickets: Vec<WeeklyTicketTotal> = ticket_totals.into_values().collect();
    tickets.sort_by(|a, b| b.total_ms.cmp(&a.total_ms));

    Ok(WeeklyReport { week_start: format_local_date(monday), days, tickets })
}

pub fn get_ticket_day_breakdown_impl(
    conn: &Connection,
    ticket_id: i64,
) -> Result<Vec<DayBreakdownRow>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT started_at, ended_at FROM time_entries WHERE ticket_id = ?1 ORDER BY started_at ASC",
    )?;
    let now = now_ms();
    let entries: Vec<(i64, Option<i64>)> = stmt
        .query_map(params![ticket_id], |r| Ok((r.get(0)?, r.get(1)?)))?
        .collect::<rusqlite::Result<_>>()?;

    let mut totals: HashMap<chrono::NaiveDate, i64> = HashMap::new();
    let mut order: Vec<chrono::NaiveDate> = Vec::new();
    for (started_at, ended_at) in entries {
        let effective_end = ended_at.unwrap_or(now);
        for (day, ms) in split_duration_by_local_day(started_at, effective_end) {
            if !totals.contains_key(&day) {
                order.push(day);
            }
            *totals.entry(day).or_insert(0) += ms;
        }
    }

    order.sort();
    Ok(order
        .into_iter()
        .map(|day| DayBreakdownRow { day: format_local_date(day), total_ms: totals[&day] })
        .collect())
}

#[tauri::command]
pub fn get_daily_report(state: State<AppState>, date: String) -> Result<DailyReport, AppError> {
    let conn = state.db.lock().unwrap();
    get_daily_report_impl(&conn, &date)
}

#[tauri::command]
pub fn get_weekly_report(state: State<AppState>, week_start_date: String) -> Result<WeeklyReport, AppError> {
    let conn = state.db.lock().unwrap();
    get_weekly_report_impl(&conn, &week_start_date)
}

#[tauri::command]
pub fn get_ticket_day_breakdown(state: State<AppState>, ticket_id: i64) -> Result<Vec<DayBreakdownRow>, AppError> {
    let conn = state.db.lock().unwrap();
    get_ticket_day_breakdown_impl(&conn, ticket_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::sessions::create_manual_session_impl;
    use crate::commands::tickets::create_ticket_impl;
    use crate::db::connection::open_in_memory;
    use crate::db::migrations::run_migrations;
    use crate::models::NewTicketInput;
    use crate::util::time::local_day_bounds_ms;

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
    fn test_get_daily_report_splits_midnight_crossing_session_correctly() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let today = chrono::Local::now().date_naive();
        let tomorrow = today + chrono::Duration::days(1);
        let (_, midnight) = local_day_bounds_ms(today);

        let started_at = midnight - 30 * 60_000;
        let ended_at = midnight + 30 * 60_000;
        create_manual_session_impl(&conn, a, started_at, ended_at, None).unwrap();

        let today_report = get_daily_report_impl(&conn, &format_local_date(today)).unwrap();
        assert_eq!(today_report.day_total_ms, 30 * 60_000);

        let tomorrow_report = get_daily_report_impl(&conn, &format_local_date(tomorrow)).unwrap();
        assert_eq!(tomorrow_report.day_total_ms, 30 * 60_000);
    }

    #[test]
    fn test_get_daily_report_lifetime_total_is_not_double_counted_across_days() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let today = chrono::Local::now().date_naive();
        let (_, midnight) = local_day_bounds_ms(today);
        let started_at = midnight - 30 * 60_000;
        let ended_at = midnight + 30 * 60_000;
        create_manual_session_impl(&conn, a, started_at, ended_at, None).unwrap();

        let today_report = get_daily_report_impl(&conn, &format_local_date(today)).unwrap();
        assert_eq!(today_report.rows[0].lifetime_total_ms, 60 * 60_000);
    }

    #[test]
    fn test_get_daily_report_yesterday_only_shows_yesterdays_work() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let b = make_ticket(&conn, "B");
        let today = chrono::Local::now().date_naive();
        let yesterday = today - chrono::Duration::days(1);

        let (y_start, _) = local_day_bounds_ms(yesterday);
        let (t_start, _) = local_day_bounds_ms(today);

        create_manual_session_impl(&conn, a, y_start + 3_600_000, y_start + 2 * 3_600_000, None).unwrap();
        create_manual_session_impl(&conn, b, t_start + 3_600_000, t_start + 2 * 3_600_000, None).unwrap();

        let yesterday_report = get_daily_report_impl(&conn, &format_local_date(yesterday)).unwrap();
        assert_eq!(yesterday_report.rows.len(), 1);
        assert_eq!(yesterday_report.rows[0].ticket_id, a);

        let today_report = get_daily_report_impl(&conn, &format_local_date(today)).unwrap();
        assert_eq!(today_report.rows.len(), 1);
        assert_eq!(today_report.rows[0].ticket_id, b);
    }

    #[test]
    fn test_get_weekly_report_aggregates_seven_days_correctly() {
        let conn = setup();
        let a = make_ticket(&conn, "A");
        let today = chrono::Local::now().date_naive();
        let monday = monday_of_week(today);
        let (monday_start, _) = local_day_bounds_ms(monday);

        create_manual_session_impl(&conn, a, monday_start + 3_600_000, monday_start + 2 * 3_600_000, None).unwrap();
        let tuesday_start = monday_start + 24 * 3_600_000;
        create_manual_session_impl(&conn, a, tuesday_start + 3_600_000, tuesday_start + 2 * 3_600_000, None)
            .unwrap();

        let report = get_weekly_report_impl(&conn, &format_local_date(monday)).unwrap();
        assert_eq!(report.days.len(), 7);
        assert_eq!(report.tickets.len(), 1);
        assert_eq!(report.tickets[0].total_ms, 2 * 3_600_000);
    }
}
