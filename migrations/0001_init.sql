CREATE TABLE IF NOT EXISTS tax_settings (
  id TEXT PRIMARY KEY,
  hst_rate REAL NOT NULL DEFAULT 13.00,
  filing_frequency TEXT NOT NULL DEFAULT 'quarterly'
    CHECK (filing_frequency IN ('monthly', 'quarterly', 'annual')),
  income_tax_reserve_pct REAL,
  fiscal_year_start TEXT NOT NULL,
  is_hst_registered INTEGER NOT NULL DEFAULT 1 CHECK (is_hst_registered IN (0, 1)),
  category_claimable_pct TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS tax_periods (
  id TEXT PRIMARY KEY,
  period_type TEXT NOT NULL CHECK (period_type IN ('monthly', 'quarterly', 'annual')),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'filed')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('invoice', 'receipt')),
  file_key TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ocr_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (ocr_status IN ('pending', 'parsed', 'needs_review')),
  raw_ocr_json TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  document_ids TEXT NOT NULL DEFAULT '[]',
  direction TEXT NOT NULL CHECK (direction IN ('income', 'expense')),
  vendor TEXT NOT NULL DEFAULT '',
  txn_date TEXT NOT NULL,
  subtotal REAL NOT NULL DEFAULT 0,
  hst_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT '',
  claimable_pct REAL NOT NULL DEFAULT 100,
  tax_period_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS filings (
  id TEXT PRIMARY KEY,
  tax_period_id TEXT NOT NULL,
  filing_type TEXT NOT NULL CHECK (filing_type IN ('hst', 'income_tax')),
  filed_date TEXT NOT NULL,
  amount_filed REAL NOT NULL DEFAULT 0,
  reference_number TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS tax_periods_updated_at_idx ON tax_periods (updated_at);
CREATE INDEX IF NOT EXISTS documents_updated_at_idx ON documents (updated_at);
CREATE INDEX IF NOT EXISTS transactions_updated_at_idx ON transactions (updated_at);
CREATE INDEX IF NOT EXISTS filings_updated_at_idx ON filings (updated_at);
CREATE INDEX IF NOT EXISTS transactions_tax_period_idx ON transactions (tax_period_id);
CREATE INDEX IF NOT EXISTS transactions_txn_date_idx ON transactions (txn_date);
CREATE INDEX IF NOT EXISTS filings_tax_period_idx ON filings (tax_period_id);

INSERT OR IGNORE INTO tax_settings (id, hst_rate, filing_frequency, fiscal_year_start, updated_at)
VALUES ('default', 13.00, 'quarterly', date('now', 'start of year'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
