import { neon } from "@neondatabase/serverless";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS households (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    invite_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS months (
    id SERIAL PRIMARY KEY,
    household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    ym TEXT NOT NULL,
    closed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (household_id, ym)
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    UNIQUE (household_id, name)
  )`,
  `CREATE TABLE IF NOT EXISTS month_budgets (
    month_id INTEGER NOT NULL REFERENCES months(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    planned DOUBLE PRECISION NOT NULL DEFAULT 0,
    PRIMARY KEY (month_id, category_id)
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    month_id INTEGER NOT NULL REFERENCES months(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    day INTEGER NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    user_id INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS incomes (
    id SERIAL PRIMARY KEY,
    month_id INTEGER NOT NULL REFERENCES months(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    label TEXT NOT NULL,
    quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    unit_price DOUBLE PRECISION NOT NULL DEFAULT 0,
    user_id INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS fixed_charges (
    id SERIAL PRIMARY KEY,
    month_id INTEGER NOT NULL REFERENCES months(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '',
    recurring BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target DOUBLE PRECISION NOT NULL,
    saved DOUBLE PRECISION NOT NULL DEFAULT 0,
    deadline TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
];

let sqlClient = null;
let schemaPromise = null;

export function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL manquant : configurez la variable d'environnement.");
  }
  if (!sqlClient) {
    sqlClient = neon(process.env.DATABASE_URL);
  }
  return sqlClient;
}

export async function ensureSchema() {
  if (!schemaPromise) {
    const sql = getSql();
    schemaPromise = (async () => {
      for (const stmt of SCHEMA) {
        await sql.query(stmt);
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
}

/** Exécute une requête SQL paramétrée ($1, $2…) et retourne les lignes. */
export async function q(text, params = []) {
  await ensureSchema();
  const sql = getSql();
  return sql.query(text, params);
}

/** Retourne la première ligne ou null. */
export async function q1(text, params = []) {
  const rows = await q(text, params);
  return rows[0] ?? null;
}

/** Construit un INSERT multi-lignes à partir d'un tableau de lignes. */
export async function insertMany(table, columns, rows, returning = "") {
  if (!rows.length) return [];
  const params = [];
  const tuples = rows.map((row) => {
    const ph = row.map((val) => {
      params.push(val);
      return `$${params.length}`;
    });
    return `(${ph.join(", ")})`;
  });
  const text = `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${tuples.join(", ")} ${returning}`;
  return q(text, params);
}
