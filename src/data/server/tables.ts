import { getCloudflareContext } from "@opennextjs/cloudflare";
import { decodeRow, encodeRow } from "./codec";

export const TABLES = {
  transactions: "transactions",
  filings: "filings",
  periods: "tax_periods",
  documents: "documents",
  settings: "tax_settings",
} as const;

const PAGE_SIZE = 1000;

const TABLE_NAMES = new Set<string>(Object.values(TABLES));
const FILTER_COLUMNS = new Set(["tax_period_id"]);
const COLUMN_NAME = /^[a-z_]+$/;

type SyncedKey = { id: string; updated_at: string };

type Cursor = { updatedAt: string; id: string };

function db() {
  return getCloudflareContext().env.DB;
}

function checkedTable(table: string) {
  if (!TABLE_NAMES.has(table)) throw new Error(`Unknown table: ${table}`);
  return table;
}

async function selectRows<Row>(sql: string, params: unknown[]): Promise<Row[]> {
  const { results } = await db()
    .prepare(sql)
    .bind(...params)
    .all<Record<string, unknown>>();
  return results.map((row) => decodeRow<Row>(row));
}

export async function fetchSince<Row extends SyncedKey>(
  table: string,
  since: string | null,
): Promise<Row[]> {
  const name = checkedTable(table);
  const rows: Row[] = [];
  let cursor: Cursor | null = null;

  for (;;) {
    let where = "";
    let params: unknown[] = [];
    if (cursor) {
      where = "WHERE updated_at > ? OR (updated_at = ? AND id > ?)";
      params = [cursor.updatedAt, cursor.updatedAt, cursor.id];
    } else if (since) {
      where = "WHERE updated_at > ?";
      params = [since];
    }

    const page = await selectRows<Row>(
      `SELECT * FROM ${name} ${where} ORDER BY updated_at ASC, id ASC LIMIT ${PAGE_SIZE}`,
      params,
    );
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;

    const last = page[page.length - 1];
    cursor = { updatedAt: last.updated_at, id: last.id };
  }
}

export async function fetchLiveRowsBy<Row extends SyncedKey>(
  table: string,
  column: string,
  value: string,
): Promise<Row[]> {
  const name = checkedTable(table);
  if (!FILTER_COLUMNS.has(column)) throw new Error(`Unsupported filter column: ${column}`);
  return selectRows<Row>(
    `SELECT * FROM ${name} WHERE ${column} = ? AND deleted_at IS NULL ORDER BY updated_at ASC`,
    [value],
  );
}

export async function upsertRow<Row>(table: string, row: object): Promise<Row> {
  const name = checkedTable(table);
  const encoded = encodeRow({ ...row, updated_at: new Date().toISOString() });
  const columns = Object.keys(encoded);
  if (!columns.every((column) => COLUMN_NAME.test(column))) {
    throw new Error("Invalid column name");
  }

  const updates = columns
    .filter((column) => column !== "id")
    .map((column) => `${column} = excluded.${column}`);
  const sql = `INSERT INTO ${name} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")}) ON CONFLICT(id) DO UPDATE SET ${updates.join(", ")} RETURNING *`;

  const saved = await db()
    .prepare(sql)
    .bind(...columns.map((column) => encoded[column]))
    .first<Record<string, unknown>>();
  if (!saved) throw new Error(`Upsert into ${name} returned no row`);
  return decodeRow<Row>(saved);
}

export async function softDeleteRow(table: string, id: string): Promise<void> {
  const name = checkedTable(table);
  const now = new Date().toISOString();
  await db()
    .prepare(`UPDATE ${name} SET deleted_at = ?, updated_at = ? WHERE id = ?`)
    .bind(now, now, id)
    .run();
}

export async function fetchRowById<Row>(table: string, id: string): Promise<Row | null> {
  const name = checkedTable(table);
  const row = await db()
    .prepare(`SELECT * FROM ${name} WHERE id = ?`)
    .bind(id)
    .first<Record<string, unknown>>();
  return row ? decodeRow<Row>(row) : null;
}

export async function pingDatabase(): Promise<number> {
  const row = await db()
    .prepare(`SELECT COUNT(*) AS count FROM ${TABLES.settings}`)
    .first<{ count: number }>();
  return row?.count ?? 0;
}
