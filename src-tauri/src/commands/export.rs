use std::fs::File;

use rusqlite::{params, Connection};
use tauri::State;

use crate::commands::reports::{get_daily_report_impl, get_weekly_report_impl};
use crate::error::AppError;
use crate::models::{Comment, StatusHistoryEntry, Ticket, TimeEntry};
use crate::state::AppState;
use crate::util::time::now_ms;

#[derive(serde::Serialize)]
struct FullExport {
    tickets: Vec<Ticket>,
    status_history: Vec<StatusHistoryEntry>,
    comments: Vec<Comment>,
    time_entries: Vec<TimeEntry>,
    exported_at: i64,
}

fn all_tickets(conn: &Connection) -> Result<Vec<Ticket>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, external_key, url, title, description, status, created_at, updated_at FROM tickets",
    )?;
    let rows = stmt.query_map([], |r| {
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
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn all_status_history(conn: &Connection) -> Result<Vec<StatusHistoryEntry>, AppError> {
    let mut stmt =
        conn.prepare("SELECT id, ticket_id, from_status, to_status, changed_at FROM status_history")?;
    let rows = stmt.query_map([], |r| {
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

fn all_comments(conn: &Connection) -> Result<Vec<Comment>, AppError> {
    let mut stmt = conn.prepare("SELECT id, ticket_id, body, created_at, updated_at FROM comments")?;
    let rows = stmt.query_map([], |r| {
        Ok(Comment {
            id: r.get(0)?,
            ticket_id: r.get(1)?,
            body: r.get(2)?,
            created_at: r.get(3)?,
            updated_at: r.get(4)?,
        })
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn all_time_entries(conn: &Connection) -> Result<Vec<TimeEntry>, AppError> {
    let mut stmt = conn.prepare("SELECT id, ticket_id, started_at, ended_at, note FROM time_entries")?;
    let rows = stmt.query_map([], |r| {
        Ok(TimeEntry {
            id: r.get(0)?,
            ticket_id: r.get(1)?,
            started_at: r.get(2)?,
            ended_at: r.get(3)?,
            note: r.get(4)?,
        })
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

pub fn export_json_impl(conn: &Connection, target_path: &str) -> Result<(), AppError> {
    let export = FullExport {
        tickets: all_tickets(conn)?,
        status_history: all_status_history(conn)?,
        comments: all_comments(conn)?,
        time_entries: all_time_entries(conn)?,
        exported_at: now_ms(),
    };
    let file = File::create(target_path)
        .map_err(|e| AppError::InvalidInput(format!("Could not write to {}: {}", target_path, e)))?;
    serde_json::to_writer_pretty(file, &export)
        .map_err(|e| AppError::InvalidInput(format!("Could not serialize export: {}", e)))?;
    Ok(())
}

fn write_csv_report(
    target_path: &str,
    header: &[&str],
    rows: Vec<Vec<String>>,
) -> Result<(), AppError> {
    let file = File::create(target_path)
        .map_err(|e| AppError::InvalidInput(format!("Could not write to {}: {}", target_path, e)))?;
    let mut writer = csv::Writer::from_writer(file);
    writer
        .write_record(header)
        .map_err(|e| AppError::InvalidInput(e.to_string()))?;
    for row in rows {
        writer.write_record(&row).map_err(|e| AppError::InvalidInput(e.to_string()))?;
    }
    writer.flush().map_err(|e| AppError::InvalidInput(e.to_string()))?;
    Ok(())
}

pub fn export_daily_csv_impl(conn: &Connection, date: &str, target_path: &str) -> Result<(), AppError> {
    let report = get_daily_report_impl(conn, date)?;
    let rows = report
        .rows
        .iter()
        .map(|r| {
            vec![
                r.external_key.clone().unwrap_or_default(),
                r.title.clone(),
                r.status.clone(),
                r.day_total_ms.to_string(),
                r.lifetime_total_ms.to_string(),
                r.session_count.to_string(),
            ]
        })
        .collect();
    write_csv_report(
        target_path,
        &["key", "title", "status", "day_total_ms", "lifetime_total_ms", "session_count"],
        rows,
    )
}

pub fn export_weekly_csv_impl(
    conn: &Connection,
    week_start_date: &str,
    target_path: &str,
) -> Result<(), AppError> {
    let report = get_weekly_report_impl(conn, week_start_date)?;

    let file = File::create(target_path)
        .map_err(|e| AppError::InvalidInput(format!("Could not write to {}: {}", target_path, e)))?;
    let mut writer = csv::Writer::from_writer(file);

    writer
        .write_record(["section", "date_or_key", "title", "total_ms"])
        .map_err(|e| AppError::InvalidInput(e.to_string()))?;
    for day in &report.days {
        writer
            .write_record(["day", &day.date, "", &day.total_ms.to_string()])
            .map_err(|e| AppError::InvalidInput(e.to_string()))?;
    }
    for ticket in &report.tickets {
        writer
            .write_record([
                "ticket",
                ticket.external_key.as_deref().unwrap_or(""),
                &ticket.title,
                &ticket.total_ms.to_string(),
            ])
            .map_err(|e| AppError::InvalidInput(e.to_string()))?;
    }
    writer.flush().map_err(|e| AppError::InvalidInput(e.to_string()))?;
    Ok(())
}

pub fn backup_database_impl(conn: &Connection, target_path: &str) -> Result<(), AppError> {
    conn.execute("VACUUM INTO ?1", params![target_path])?;
    Ok(())
}

#[tauri::command]
pub fn export_json(state: State<AppState>, target_path: String) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    export_json_impl(&conn, &target_path)
}

#[tauri::command]
pub fn export_daily_csv(state: State<AppState>, date: String, target_path: String) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    export_daily_csv_impl(&conn, &date, &target_path)
}

#[tauri::command]
pub fn export_weekly_csv(
    state: State<AppState>,
    week_start_date: String,
    target_path: String,
) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    export_weekly_csv_impl(&conn, &week_start_date, &target_path)
}

#[tauri::command]
pub fn backup_database(state: State<AppState>, target_path: String) -> Result<(), AppError> {
    let conn = state.db.lock().unwrap();
    backup_database_impl(&conn, &target_path)
}
