CREATE TABLE applications (
  id INTEGER PRIMARY KEY,
  event_id TEXT NOT NULL,
  child_name TEXT NOT NULL,
  child_age INTEGER NOT NULL,
  guardian_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  wants_to_make TEXT NOT NULL,
  photo TEXT NOT NULL CHECK (photo IN ('ok', 'no_face', 'ng')),
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+9 hours'))
);

CREATE INDEX applications_event_id ON applications (event_id);
