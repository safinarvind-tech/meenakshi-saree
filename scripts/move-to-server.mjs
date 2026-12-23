// One-time move to your own server (Hostinger VPS + Coolify): copies everything from the old
// database (Neon) into the server's database, downloads every photo from Supabase Storage onto
// the server's disk, and points the photo links at the copies. Run it once, before switching the domain.
//
// In Coolify → the app → Terminal:
//   OLD_DATABASE_URL='postgresql://…neon…' node /migrate/move-to-server.mjs --yes
//
// Needs: DATABASE_URL (the new, empty database; the app has already set up its tables on start),
// OLD_DATABASE_URL, STORAGE_DIR (set in the Docker image). The old database is only read, never changed.
// Safe to run again: it empties the new database first, and skips photos already downloaded.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pg = require("pg");

const OLD = process.env.OLD_DATABASE_URL;
const NEW = process.env.DATABASE_URL;
const STORAGE = path.resolve(process.env.STORAGE_DIR || "storage");
if (!OLD || !NEW) throw new Error("Set OLD_DATABASE_URL (Neon) and DATABASE_URL (the new database).");
if (OLD === NEW) throw new Error("OLD_DATABASE_URL and DATABASE_URL are the same database.");
if (!process.argv.includes("--yes")) {
  console.log("This replaces everything in the NEW database with the data from the old one. Add --yes to go ahead.");
  process.exit(1);
}

const old = new pg.Client({ connectionString: OLD });
const db = new pg.Client({ connectionString: NEW });
// A dropped connection is reported by the query that needed it; don't let it crash the run on its own
old.on("error", (e) => console.log(`(old database connection closed: ${e.message})`));
db.on("error", (e) => console.log(`(new database connection closed: ${e.message})`));
await old.connect();
await db.connect();
const q = (c, sql, params) => c.query(sql, params).then((r) => r.rows);
const ident = (s) => `"${s.replace(/"/g, '""')}"`;

// ---------- 1. Data
const tables = (await q(old, `select tablename from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations' order by tablename`)).map(
  (r) => r.tablename,
);
const newTables = new Set((await q(db, `select tablename from pg_tables where schemaname = 'public'`)).map((r) => r.tablename));
const missing = tables.filter((t) => !newTables.has(t));
if (missing.length) throw new Error(`The new database is missing tables (${missing.join(", ")}). Start the app once so it sets them up, then run this again.`);

console.log(`Copying ${tables.length} tables…`);
await db.query("begin");
// Load in any order: foreign-key checks are off for this session only
await db.query("set session_replication_role = replica");
await db.query(`truncate ${tables.map(ident).join(", ")} cascade`);
const counts = {};
for (const t of tables) {
  const rows = (await q(old, `select row_to_json(x) as r from ${ident(t)} x`)).map((r) => r.r);
  for (let i = 0; i < rows.length; i += 500) {
    await db.query(`insert into ${ident(t)} select * from json_populate_recordset(null::${ident(t)}, $1::json)`, [JSON.stringify(rows.slice(i, i + 500))]);
  }
  counts[t] = rows.length;
  console.log(`  ${t}: ${rows.length}`);
}
await db.query("set session_replication_role = default");
// Auto-numbers (order numbers…) continue after the highest copied value
for (const s of await q(
  db,
  `select seq.relname as seq, tbl.relname as tbl, col.attname as col
     from pg_class seq join pg_depend d on d.objid = seq.oid and d.deptype in ('a','i')
     join pg_class tbl on tbl.oid = d.refobjid join pg_attribute col on col.attrelid = tbl.oid and col.attnum = d.refobjsubid
    where seq.relkind = 'S'`,
)) {
  await db.query(`select setval($1, coalesce((select max(${ident(s.col)}) from ${ident(s.tbl)}), 0) + 1, false)`, [ident(s.seq)]);
}
await db.query("commit");
// Done with the old database: close it now, so a sleeping Neon (it suspends idle databases) can't stop the run later
await old.end();

// ---------- 2. Photos: find every Supabase photo link in any text or JSON column
const columns = await q(
  db,
  `select table_name as t, column_name as c, data_type as type from information_schema.columns
    where table_schema = 'public' and table_name <> '_prisma_migrations' and data_type in ('text', 'character varying', 'json', 'jsonb', 'ARRAY')`,
);
const SUPA = /https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/[^/"\s]+\//g;
const URL_RE = /https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/[^/"\s]+\/[^"\s,)}\]]+/g;
const urls = new Set();
const prefixes = new Set();
for (const { t, c } of columns) {
  for (const r of await q(db, `select ${ident(c)}::text as v from ${ident(t)} where ${ident(c)}::text like '%.supabase.co/storage/%'`)) {
    for (const u of r.v.match(URL_RE) ?? []) urls.add(u.replace(/\\"$/, ""));
    for (const p of r.v.match(SUPA) ?? []) prefixes.add(p);
  }
}
console.log(`\nDownloading ${urls.size} photos (and their smaller copies) to ${STORAGE}…`);
const variant = (u, w) => u.replace(/\.(jpe?g|png|webp)$/i, `-w${w}.webp`);
let done = 0;
const failed = [];
async function save(url, key, fallback) {
  const file = path.join(STORAGE, ...key.split("/"));
  if (existsSync(file)) return true;
  let res = await fetch(url).catch(() => null);
  if ((!res || !res.ok) && fallback) res = await fetch(fallback).catch(() => null);
  if (!res || !res.ok) return false;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  return true;
}
for (const u of urls) {
  const prefix = [...prefixes].find((p) => u.startsWith(p));
  const key = decodeURIComponent(u.slice(prefix.length));
  if (!(await save(u, key))) failed.push(u);
  else if (/\.(jpe?g|png|webp)$/i.test(key)) for (const w of [640, 1200]) await save(variant(u, w), variant(key, w), u); // older photos: use the full one
  if (++done % 25 === 0) console.log(`  ${done}/${urls.size}`);
}
if (failed.length) {
  console.log(`\n${failed.length} photo(s) could not be downloaded, so their links were left unchanged:`);
  for (const f of failed) console.log("  " + f);
}

// ---------- 3. Point the links at the server's copies (/media/…)
let changed = 0;
for (const prefix of prefixes) {
  for (const { t, c, type } of columns) {
    const cast = type === "ARRAY" ? "text[]" : type === "jsonb" ? "jsonb" : type === "json" ? "json" : null;
    const set = cast ? `replace(${ident(c)}::text, $1, '/media/')::${cast}` : `replace(${ident(c)}, $1, '/media/')`;
    const r = await db.query(`update ${ident(t)} set ${ident(c)} = ${set} where ${ident(c)}::text like '%' || $1 || '%'`, [prefix]);
    changed += r.rowCount;
  }
}

// ---------- 4. Check
let ok = true;
for (const t of tables) {
  const n = Number((await q(db, `select count(*)::int as n from ${ident(t)}`))[0].n);
  if (n !== counts[t]) {
    ok = false;
    console.log(`MISMATCH ${t}: old ${counts[t]}, new ${n}`);
  }
}
let left = 0;
for (const { t, c } of columns)
  left += Number((await q(db, `select count(*)::int as n from ${ident(t)} where ${ident(c)}::text like '%.supabase.co/storage/%'`))[0].n);
console.log(`\nRows copied: ${Object.values(counts).reduce((a, b) => a + b, 0)} in ${tables.length} tables${ok ? " (all counts match)" : ""}`);
console.log(`Photos on the server: ${urls.size - failed.length} of ${urls.size}. Links updated: ${changed}. Links still pointing at Supabase: ${left}.`);
console.log(
  ok && !failed.length && !left
    ? "\nALL DONE. Remove SUPABASE_URL and SUPABASE_SECRET_KEY from the app's settings in Coolify and redeploy."
    : "\nFinished with warnings (see above).",
);
await db.end();
