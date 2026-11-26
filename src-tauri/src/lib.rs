pub mod commands;
pub mod db;
pub mod error;
pub mod models;
pub mod state;
pub mod util;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&app_data_dir)?;
            let conn = db::connection::open_connection(&app_data_dir.join("sprint_desk.sqlite"))
                .expect("failed to open database");
            db::migrations::run_migrations(&conn).expect("failed to run migrations");
            app.manage(state::AppState { db: std::sync::Mutex::new(conn) });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::tickets::list_tickets,
            commands::tickets::get_ticket,
            commands::tickets::create_ticket,
            commands::tickets::update_ticket,
            commands::tickets::delete_ticket,
            commands::tickets::set_ticket_status,
            commands::tickets::list_status_history,
            commands::timer::get_active_timer,
            commands::timer::start_timer,
            commands::timer::pause_timer,
            commands::comments::list_comments,
            commands::comments::create_comment,
            commands::comments::update_comment,
            commands::comments::delete_comment,
            commands::sessions::list_sessions_for_ticket,
            commands::sessions::create_manual_session,
            commands::sessions::update_session,
            commands::sessions::delete_session,
            commands::reports::get_daily_report,
            commands::reports::get_weekly_report,
            commands::reports::get_ticket_day_breakdown,
            commands::export::export_json,
            commands::export::export_daily_csv,
            commands::export::export_weekly_csv,
            commands::export::backup_database,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
