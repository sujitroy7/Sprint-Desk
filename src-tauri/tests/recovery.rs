use sprint_desk_lib::commands::tickets::create_ticket_impl;
use sprint_desk_lib::commands::timer::{get_active_timer_impl, start_timer_impl};
use sprint_desk_lib::db::connection::open_connection;
use sprint_desk_lib::db::migrations::run_migrations;
use sprint_desk_lib::models::NewTicketInput;

#[test]
fn test_open_session_recovery_on_startup_reports_as_running() {
    let dir = tempfile::tempdir().unwrap();
    let db_path = dir.path().join("sprint_desk.sqlite");

    let ticket_id = {
        let mut conn = open_connection(&db_path).unwrap();
        run_migrations(&conn).unwrap();
        let ticket = create_ticket_impl(
            &conn,
            NewTicketInput {
                external_key: None,
                url: None,
                title: "Recover me".to_string(),
                description: None,
            },
        )
        .unwrap();
        start_timer_impl(&mut conn, ticket.id).unwrap();
        ticket.id
        // conn dropped here, simulating the app quitting while a timer is running
    };

    // Reopen a fresh connection against the same file, as a fresh process would on relaunch.
    let conn = open_connection(&db_path).unwrap();
    let active = get_active_timer_impl(&conn).unwrap().expect("timer should still be running");
    assert_eq!(active.ticket_id, ticket_id);
    assert!(active.entry.ended_at.is_none());
}
