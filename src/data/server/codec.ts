const JSON_COLUMNS = new Set(["items", "document_ids", "category_claimable_pct", "raw_ocr_json"]);
const BOOLEAN_COLUMNS = new Set(["is_hst_registered"]);

type SqlValue = string | number | null;

function encodeValue(column: string, value: unknown): SqlValue {
  if (JSON_COLUMNS.has(column)) return JSON.stringify(value);
  if (BOOLEAN_COLUMNS.has(column)) return value ? 1 : 0;
  return value as SqlValue;
}

function decodeValue(column: string, value: unknown): unknown {
  if (value === null) return null;
  if (JSON_COLUMNS.has(column)) return JSON.parse(value as string);
  if (BOOLEAN_COLUMNS.has(column)) return value === 1;
  return value;
}

export function encodeRow(row: Record<string, unknown>): Record<string, SqlValue> {
  const encoded: Record<string, SqlValue> = {};
  for (const [column, value] of Object.entries(row)) {
    if (value !== undefined) encoded[column] = encodeValue(column, value);
  }
  return encoded;
}

export function decodeRow<Row>(row: Record<string, unknown>): Row {
  const decoded: Record<string, unknown> = {};
  for (const [column, value] of Object.entries(row)) {
    decoded[column] = decodeValue(column, value);
  }
  return decoded as Row;
}
