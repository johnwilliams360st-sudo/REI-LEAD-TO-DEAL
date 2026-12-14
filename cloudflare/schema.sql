CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  submitted_at TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'US Eastern',
  form_type TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  business_type TEXT NOT NULL DEFAULT '',
  service TEXT NOT NULL DEFAULT '',
  tools TEXT NOT NULL DEFAULT '',
  schedule TEXT NOT NULL DEFAULT '',
  preferred_time TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_inquiries_submitted_at ON inquiries(submitted_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_email ON inquiries(email);

CREATE TABLE IF NOT EXISTS inquiry_rate_limits (
  ip_hash TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, bucket)
);
