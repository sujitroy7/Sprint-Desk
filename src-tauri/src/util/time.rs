use chrono::{Datelike, Duration, Local, NaiveDate, NaiveDateTime, TimeZone};

pub fn now_ms() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

/// Converts a local naive datetime to UTC millis, resolving DST ambiguity by
/// preferring the earlier of two possible instants (fall-back) or the only
/// valid instant adjacent to a gap (spring-forward) - this app never needs
/// sub-hour precision at the handful of midnights per year where this matters.
fn local_naive_to_ms(naive: NaiveDateTime) -> i64 {
    match Local.from_local_datetime(&naive) {
        chrono::LocalResult::Single(dt) => dt.timestamp_millis(),
        chrono::LocalResult::Ambiguous(earliest, _latest) => earliest.timestamp_millis(),
        chrono::LocalResult::None => {
            // Spring-forward gap: nudge forward an hour and retry.
            let bumped = naive + Duration::hours(1);
            Local
                .from_local_datetime(&bumped)
                .single()
                .map(|dt| dt.timestamp_millis())
                .unwrap_or_else(|| Local::now().timestamp_millis())
        }
    }
}

pub fn ms_to_local_date(ms: i64) -> NaiveDate {
    Local
        .timestamp_millis_opt(ms)
        .unwrap()
        .date_naive()
}

/// Local midnight bounds [start_ms, end_ms) for a given local calendar date.
pub fn local_day_bounds_ms(day: NaiveDate) -> (i64, i64) {
    let start_naive = day.and_hms_opt(0, 0, 0).unwrap();
    let end_naive = (day + Duration::days(1)).and_hms_opt(0, 0, 0).unwrap();
    (local_naive_to_ms(start_naive), local_naive_to_ms(end_naive))
}

pub fn parse_local_date(s: &str) -> Result<NaiveDate, chrono::ParseError> {
    NaiveDate::parse_from_str(s, "%Y-%m-%d")
}

pub fn format_local_date(day: NaiveDate) -> String {
    day.format("%Y-%m-%d").to_string()
}

pub fn fmt_local(ms: i64) -> String {
    Local
        .timestamp_millis_opt(ms)
        .unwrap()
        .format("%Y-%m-%d %H:%M")
        .to_string()
}

pub fn monday_of_week(day: NaiveDate) -> NaiveDate {
    let weekday_from_monday = day.weekday().num_days_from_monday() as i64;
    day - Duration::days(weekday_from_monday)
}

/// Walk an arbitrary-length [started_at, ended_at) interval, splitting it into
/// per-local-calendar-day chunks.
pub fn split_duration_by_local_day(started_at_ms: i64, ended_at_ms: i64) -> Vec<(NaiveDate, i64)> {
    let mut result = Vec::new();
    let mut cursor = started_at_ms;
    while cursor < ended_at_ms {
        let day = ms_to_local_date(cursor);
        let (_, next_midnight_ms) = local_day_bounds_ms(day);
        let chunk_end = ended_at_ms.min(next_midnight_ms);
        result.push((day, chunk_end - cursor));
        cursor = chunk_end;
    }
    result
}

/// Clip a single [started_at, ended_at) interval to a fixed [window_start, window_end)
/// window, returning 0 if there is no overlap.
pub fn clip_to_window(started_at: i64, ended_at: i64, window_start: i64, window_end: i64) -> i64 {
    let s = started_at.max(window_start);
    let e = ended_at.min(window_end);
    (e - s).max(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ymd(y: i32, m: u32, d: u32) -> NaiveDate {
        NaiveDate::from_ymd_opt(y, m, d).unwrap()
    }

    #[test]
    fn test_split_duration_within_single_day() {
        let day = ymd(2026, 11, 26);
        let (start, _) = local_day_bounds_ms(day);
        let ten_am = start + 10 * 3_600_000;
        let eleven_am = start + 11 * 3_600_000;

        let chunks = split_duration_by_local_day(ten_am, eleven_am);
        assert_eq!(chunks.len(), 1);
        assert_eq!(chunks[0].0, day);
        assert_eq!(chunks[0].1, 3_600_000);
    }

    #[test]
    fn test_split_duration_crosses_midnight_once() {
        let day1 = ymd(2026, 11, 26);
        let day2 = ymd(2026, 11, 27);
        let (_, midnight) = local_day_bounds_ms(day1);

        let started_at = midnight - 30 * 60_000; // 23:30 on day1
        let ended_at = midnight + 30 * 60_000; // 00:30 on day2

        let chunks = split_duration_by_local_day(started_at, ended_at);
        assert_eq!(chunks.len(), 2);
        assert_eq!(chunks[0], (day1, 30 * 60_000));
        assert_eq!(chunks[1], (day2, 30 * 60_000));
    }

    #[test]
    fn test_split_duration_spans_multiple_days() {
        let day1 = ymd(2026, 11, 26);
        let (start, _) = local_day_bounds_ms(day1);
        let ended_at = start + 3 * 24 * 3_600_000; // exactly 3 full days later

        let chunks = split_duration_by_local_day(start, ended_at);
        assert_eq!(chunks.len(), 3);
        let total: i64 = chunks.iter().map(|(_, ms)| ms).sum();
        assert_eq!(total, ended_at - start);
    }

    #[test]
    fn test_split_duration_zero_length_returns_empty() {
        let chunks = split_duration_by_local_day(1000, 1000);
        assert!(chunks.is_empty());
    }

    #[test]
    fn test_local_day_bounds_ms_is_24h_on_ordinary_day() {
        let day = ymd(2026, 11, 26);
        let (start, end) = local_day_bounds_ms(day);
        assert_eq!(end - start, 24 * 3_600_000);
    }

    #[test]
    fn test_clip_to_window_no_overlap_returns_zero() {
        assert_eq!(clip_to_window(0, 100, 200, 300), 0);
        assert_eq!(clip_to_window(400, 500, 200, 300), 0);
    }

    #[test]
    fn test_clip_to_window_partial_overlap() {
        assert_eq!(clip_to_window(50, 250, 100, 300), 150);
    }

    #[test]
    fn test_monday_of_week() {
        // 2026-11-26 is a Thursday
        let thursday = ymd(2026, 11, 26);
        assert_eq!(monday_of_week(thursday), ymd(2026, 11, 23));
    }
}
