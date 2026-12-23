// Rulează migrațiile din supabase/migrations/*.sql pe baza Neon, o singură dată fiecare.
// Folosește DATABASE_URL_UNPOOLED (conexiune directă). Fără variabilă (build local) se sare peste.
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] fără DATABASE_URL, sar peste migrații");
  process.exit(0);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  const dir = new URL("../supabase/migrations/", import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    console.log(`[migrate] aplic ${f}`);
    await client.query("begin");
    try {
      await client.query(readFileSync(new URL(f, dir), "utf8"));
      await client.query("insert into schema_migrations(name) values ($1)", [f]);
      await client.query("commit");
    } catch (e) {
      await client.query("rollback");
      throw e;
    }
  }
  console.log("[migrate] gata");
} finally {
  await client.end();
}
