#[derive(Debug, serde::Serialize)]
#[serde(tag = "kind", content = "message")]
pub enum AppError {
    #[serde(rename = "overlapping_session")]
    OverlappingSession(String),
    #[serde(rename = "another_session_running")]
    AnotherSessionRunning(String),
    #[serde(rename = "not_found")]
    NotFound(String),
    #[serde(rename = "invalid_input")]
    InvalidInput(String),
    #[serde(rename = "db_error")]
    Db(String),
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let msg = match self {
            AppError::OverlappingSession(m) => m,
            AppError::AnotherSessionRunning(m) => m,
            AppError::NotFound(m) => m,
            AppError::InvalidInput(m) => m,
            AppError::Db(m) => m,
        };
        write!(f, "{}", msg)
    }
}

impl std::error::Error for AppError {}

impl From<rusqlite::Error> for AppError {
    fn from(e: rusqlite::Error) -> Self {
        AppError::Db(e.to_string())
    }
}
