CREATE TABLE tickets (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  external_key  TEXT,
  url           TEXT,
  title         TEXT NOT NULL,
  description   TEXT,
  status        TEXT NOT NULL DEFAULT 'Created',
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX idx_tickets_status        ON tickets(status);
CREATE INDEX idx_tickets_external_key  ON tickets(external_key);

CREATE TABLE status_history (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id    INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  from_status  TEXT,
  to_status    TEXT NOT NULL,
  changed_at   INTEGER NOT NULL
);
CREATE INDEX idx_status_history_ticket ON status_history(ticket_id);

CREATE TABLE comments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id   INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  body        TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX idx_comments_ticket ON comments(ticket_id);

CREATE TABLE time_entries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id   INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  started_at  INTEGER NOT NULL,
  ended_at    INTEGER,
  note        TEXT,
  -- >= rather than > : the timer-driven stop-old/start-new switch (and a Play
  -- immediately followed by Pause) can legitimately land in the same
  -- millisecond, producing a zero-duration entry. Manual session input is
  -- validated separately in sessions.rs to require strictly positive duration.
  CHECK (ended_at IS NULL OR ended_at >= started_at)
);
CREATE INDEX idx_time_entries_ticket      ON time_entries(ticket_id);
CREATE INDEX idx_time_entries_started_at  ON time_entries(started_at);

-- Enforce "at most one running time entry, globally" at the DB level.
--
-- A unique index directly on time_entries(ended_at) would NOT work: SQL unique
-- indexes treat every NULL as distinct from every other NULL, so two rows with
-- ended_at = NULL would never collide. Indexing a constant expression instead
-- means every row satisfying the WHERE clause maps to the SAME indexed value,
-- so a second one violates uniqueness.
CREATE UNIQUE INDEX idx_one_running_entry
  ON time_entries ((1))
  WHERE ended_at IS NULL;
