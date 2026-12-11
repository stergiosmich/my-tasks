import { neon } from "@neondatabase/serverless";

let _sql;
let _ready;

export function sql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("Λείπει το DATABASE_URL");
    _sql = neon(url);
  }
  return _sql;
}

// Δημιουργεί τους πίνακες αν δεν υπάρχουν (μία φορά ανά instance)
export async function db() {
  const q = sql();
  if (!_ready) {
    _ready = (async () => {
      await q`CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#64748b',
        sort INT NOT NULL DEFAULT 0
      )`;
      await q`CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        category_id INT REFERENCES categories(id) ON DELETE SET NULL,
        due_date DATE,
        remind_at TIMESTAMPTZ,
        reminded BOOLEAN NOT NULL DEFAULT FALSE,
        priority SMALLINT NOT NULL DEFAULT 2,
        done BOOLEAN NOT NULL DEFAULT FALSE,
        done_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS push_subscriptions (
        id SERIAL PRIMARY KEY,
        endpoint TEXT UNIQUE NOT NULL,
        p256dh TEXT NOT NULL,
        auth TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)`;
      const [{ n }] = await q`SELECT count(*)::int AS n FROM categories`;
      if (n === 0) {
        await q`INSERT INTO categories (name, color, sort) VALUES
          ('Ξενώνας', '#0ea5e9', 1),
          ('Ζυθοποιείο', '#d97706', 2),
          ('Οικογένεια / Παραγγελίες', '#16a34a', 3),
          ('Φίλοι', '#9333ea', 4),
          ('Προσωπικά', '#e11d48', 5)`;
      }
    })().catch((e) => {
      _ready = undefined;
      throw e;
    });
  }
  await _ready;
  return q;
}
