/**
 * Local Postgres 17 without a system install or Docker (embedded-postgres ships the real binaries).
 * Data lives in data/pg (gitignored). If a Postgres is already listening on the port, this exits quietly.
 *   npm run db:start   → starts (or reuses) Postgres on :5432 with role admin/admin and creates the two databases.
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { createConnection } from "node:net";
import { resolve } from "node:path";
import postgres from "postgres";

const ROOT = resolve(import.meta.dirname, "../../../..");
const DIR = resolve(ROOT, "data/pg");
const PORT = Number(process.env.PG_PORT ?? 5432);

function portOpen(port: number): Promise<boolean> {
  return new Promise((res) => {
    const s = createConnection({ port, host: "127.0.0.1" });
    s.once("connect", () => { s.end(); res(true); });
    s.once("error", () => res(false));
  });
}

async function ensureDbs() {
  const admin = postgres({ host: "127.0.0.1", port: PORT, user: "admin", password: "admin", database: "postgres", onnotice: () => {} });
  for (const db of ["pranrekha", "pranrekha_test"]) {
    const r = await admin`SELECT 1 FROM pg_database WHERE datname = ${db}`;
    if (!r.length) {
      await admin.unsafe(`CREATE DATABASE ${db}`);
      console.log(`created database ${db}`);
    }
  }
  await admin.end();
}

async function main() {
  if (await portOpen(PORT)) {
    console.log(`Postgres already listening on :${PORT}`);
    await ensureDbs();
    return;
  }
  const pg = new EmbeddedPostgres({
    databaseDir: DIR,
    user: "admin",
    password: "admin",
    port: PORT,
    persistent: true,
    // Windows would otherwise default to WIN1252, which cannot store Hindi/Odia or "→".
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  if (!existsSync(resolve(DIR, "PG_VERSION"))) {
    console.log("initialising cluster in data/pg …");
    await pg.initialise();
  }
  await pg.start();
  await ensureDbs();
  console.log(`Postgres 17 ready on :${PORT} (Ctrl+C to stop)`);
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => {}, 1 << 30);
}

main().catch((e) => { console.error(e); process.exit(1); });
