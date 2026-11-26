#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TicketStatus {
    Created,
    Working,
    DevelopmentDone,
    PrRaised,
    Merged,
    Testing,
    ProdPrRaised,
    Released,
}

pub const ALL_STATUSES: [TicketStatus; 8] = [
    TicketStatus::Created,
    TicketStatus::Working,
    TicketStatus::DevelopmentDone,
    TicketStatus::PrRaised,
    TicketStatus::Merged,
    TicketStatus::Testing,
    TicketStatus::ProdPrRaised,
    TicketStatus::Released,
];

impl TicketStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            TicketStatus::Created => "Created",
            TicketStatus::Working => "Working",
            TicketStatus::DevelopmentDone => "Development Done",
            TicketStatus::PrRaised => "PR Raised",
            TicketStatus::Merged => "Merged",
            TicketStatus::Testing => "Testing",
            TicketStatus::ProdPrRaised => "Prod PR Raised",
            TicketStatus::Released => "Released",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        ALL_STATUSES.iter().find(|st| st.as_str() == s).copied()
    }
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct Ticket {
    pub id: i64,
    pub external_key: Option<String>,
    pub url: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub status: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct TicketListItem {
    pub id: i64,
    pub external_key: Option<String>,
    pub url: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub status: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub lifetime_total_ms: i64,
    pub is_running: bool,
    pub session_count: i64,
    pub comment_count: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct TicketDetail {
    pub ticket: Ticket,
    pub lifetime_total_ms: i64,
    pub is_running: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct StatusHistoryEntry {
    pub id: i64,
    pub ticket_id: i64,
    pub from_status: Option<String>,
    pub to_status: String,
    pub changed_at: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct Comment {
    pub id: i64,
    pub ticket_id: i64,
    pub body: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct TimeEntry {
    pub id: i64,
    pub ticket_id: i64,
    pub started_at: i64,
    pub ended_at: Option<i64>,
    pub note: Option<String>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct ActiveTimer {
    pub entry: TimeEntry,
    pub ticket_id: i64,
    pub ticket_title: String,
    pub ticket_external_key: Option<String>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct StartTimerResult {
    pub timer: ActiveTimer,
    pub previous_status: Option<String>,
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct NewTicketInput {
    pub external_key: Option<String>,
    pub url: Option<String>,
    pub title: String,
    pub description: Option<String>,
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct UpdateTicketInput {
    pub external_key: Option<String>,
    pub url: Option<String>,
    pub title: String,
    pub description: Option<String>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct DayBreakdownRow {
    pub day: String,
    pub total_ms: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct SessionView {
    pub id: i64,
    pub started_at: i64,
    pub ended_at: Option<i64>,
    pub duration_ms: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct DailyReportRow {
    pub ticket_id: i64,
    pub external_key: Option<String>,
    pub title: String,
    pub status: String,
    pub day_total_ms: i64,
    pub lifetime_total_ms: i64,
    pub session_count: i64,
    pub sessions: Vec<SessionView>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct DailyReport {
    pub date: String,
    pub day_total_ms: i64,
    pub rows: Vec<DailyReportRow>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct DayTotal {
    pub date: String,
    pub total_ms: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct WeeklyTicketTotal {
    pub ticket_id: i64,
    pub external_key: Option<String>,
    pub title: String,
    pub total_ms: i64,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct WeeklyReport {
    pub week_start: String,
    pub days: Vec<DayTotal>,
    pub tickets: Vec<WeeklyTicketTotal>,
}
