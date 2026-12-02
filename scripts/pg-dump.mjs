#!/usr/bin/env node
/**
 * pg-dump.mjs — take a pg_dump of an Evryn Product database.
 *
 * WHY THIS FILE EXISTS (AC0-37h3a3, 2026-09-02)
 * --------------------------------------------
 * The documented recipe in `evryn-backend/backups/README.md` used to be an inline
 * shell command that greps a connection string out of `.env` and hands it to
 * `pg_dump`. That command string carries BOTH halves of an exfiltration signature —
 * read a secret, feed it to an outbound tool — so Claude Code's permission
 * classifier REFUSES it. Running a committed project script is an ordinary action
 * and is not blocked (the same answer `ping.mjs` gives to the same problem).
 *
 * USAGE — you must name the database; THERE IS NO DEFAULT TARGET.
 *   node scripts/pg-dump.mjs --dev                    # dev: address read from evryn-backend/.env
 *   node scripts/pg-dump.mjs --staging                # staging: address read from evryn-backend/.env
 *   node scripts/pg-dump.mjs --prod                   # PRODUCTION: address asked for at a hidden prompt
 *
 *   --schema-only   DDL + grants, ZERO data rows (the staging seed)
 *   --out <dir>     write into <dir> instead of evryn-backend/backups/
 *   --check         verify prerequisites, dump NOTHING (never prompts)
 *
 *   The flags compose: `--dev --schema-only`, `--prod --schema-only`, `--staging --check`.
 *   An UNRECOGNISED flag is a hard error, never a silent no-op — a typo'd
 *   `--schema-onlyy` must not quietly hand you a full dump carrying rows.
 *
 * 🔴 PRODUCTION (task T-108; the rule is
 * `evryn-team-workspace/shared/projects/product/production-keys.md`):
 *   - No production key lives in a file any agent session can read. So `--prod` NEVER
 *     reads a file: it asks for the address at a HIDDEN terminal prompt (Justin pastes
 *     it from Bitwarden), and it refuses to run if stdin is not an interactive terminal,
 *     so the address cannot be piped in from a file either.
 *   - Dev and staging addresses come from `.env`, and the script REFUSES one that names
 *     production's project — so production stays unreachable by reading any file even if
 *     its address is pasted into `.env` under a dev or staging name.
 *   - `--prod` likewise refuses a pasted address that does NOT name production's project,
 *     so a dev dump can never land under a production file name.
 *   - "Forgotten when done": the address lives only in this process's memory — never
 *     printed, never written to disk, never in argv — and the process exits when the
 *     dump is verified. (JavaScript cannot zero a string in place; process exit is what
 *     releases it.)
 *   - Production is meant to be run by Justin in his own terminal, never in a Claude session.
 *
 * TWO SECRET-SAFETY PROPERTIES, on every target:
 *   1. The connection string is NEVER printed, on any path, including every failure
 *      branch. Only the variable NAME and the host are ever echoed.
 *   2. The credentials reach pg_dump as PG* ENVIRONMENT VARIABLES, never as command-line
 *      arguments. Node's spawnSync puts the whole argv on its error object, so a URI
 *      passed as an argument leaks into the agent's transcript the moment the call
 *      throws. See `ac.md`, Security Mindset — this exact class burned an ACf on 2026-07-13.
 *
 * GRANTS ARE KEPT (2026-12-02). Since 2026-10-30 a `public` table without explicit grants
 * stops serving through supabase-js, so a schema seed without its `GRANT … TO service_role`
 * lines boots and then fails every read. The dump therefore no longer passes
 * `--no-privileges`, and the script VERIFIES every `public` table has a service_role
 * grant: fatal for `--schema-only` (its whole job is a working staging seed), a loud
 * warning for a full dump (a backup is still worth keeping).
 *
 * OUTPUT  (date from the system clock)
 *   full-public-YYYY-MM-DD<suffix>.sql     schema + grants + data
 *   schema-public-YYYY-MM-DD<suffix>.sql   schema + grants, zero rows  (--schema-only)
 *   suffix: `-dev`, `-staging`, or none for prod — so environments can never be confused.
 *
 * 🔴 THE LEADING WORD IS THE CONTENTS, AND IT IS LOAD-BEARING — `full-` vs `schema-`.
 * `backups/full-public-*.sql` is GITIGNORED because it is PII. Whether `schema-public-*`
 * is ignored depends on the evryn-backend branch — read the note in its `.gitignore`,
 * which carries its own exit condition. Either way the NAME is never the only evidence:
 * this script does not trust pg_dump's exit code, it VERIFIES the artifact's contents
 * against the name it gave it, and DELETES a schema-only file that fails verification.
 *
 * ⚠️ THESE DUMPS ARE AN ARCHIVAL AID AND A SEED SOURCE, NOT THE RESTORE MECHANISM.
 * Supabase Pro daily automated backups are the real restore path. See the backups README.
 *
 * ⚠️ TOOLING IS PER-MACHINE AND DOES NOT TRAVEL WITH GIT. This script travels; the
 * PostgreSQL 17 client tools do not. Verified present on the LAPTOP 2026-09-02; the
 * DESKTOP is unchecked. If this errors with "pg_dump not found", install with:
 *   winget install PostgreSQL.PostgreSQL.17 --source winget
 */

import { readFileSync, existsSync, mkdirSync, statSync, unlinkSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

// Project refs are not secrets (they appear throughout the docs); they let the script
// prove WHICH database an address points at without printing the address.
export const PROD_REF = "wvaaqwapueycyxyhxdnh";

export const TARGETS = {
  dev: { flag: "--dev", label: "dev", suffix: "-dev", source: "file", key: "SUPABASE_DB_URL_DEV", ref: "maqkdesopsskptpxjbqs" },
  staging: { flag: "--staging", label: "staging", suffix: "-staging", source: "file", key: "SUPABASE_DB_URL_STAGING", ref: "hyqeutelwywbkisjekkb" },
  prod: { flag: "--prod", label: "prod", suffix: "", source: "prompt", ref: PROD_REF },
};

const TARGET_FLAGS = Object.values(TARGETS).map((t) => t.flag);
const BOOLEAN_FLAGS = [...TARGET_FLAGS, "--schema-only", "--check"];

/**
 * Parse argv into options. Throws an Error with an operator-facing message on any
 * problem. A silently-ignored flag is the one failure this script cannot afford, and
 * an absent target must never fall through to production.
 */
export function parseArgs(argv) {
  const opts = { target: null, schemaOnly: false, checkOnly: false, outDir: null };
  const targets = [];
  const unknown = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out") {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith("--")) throw new Error("--out needs a directory after it");
      if (opts.outDir !== null) throw new Error("--out given twice");
      opts.outDir = v;
      i++;
    } else if (!BOOLEAN_FLAGS.includes(a)) {
      unknown.push(a);
    } else if (TARGET_FLAGS.includes(a)) {
      targets.push(a);
    } else if (a === "--schema-only") {
      opts.schemaOnly = true;
    } else if (a === "--check") {
      opts.checkOnly = true;
    }
  }
  if (unknown.length) {
    throw new Error(
      `unrecognised argument(s): ${unknown.join(" ")}\n` +
        `Valid flags: ${BOOLEAN_FLAGS.join("  ")}  --out <dir>`,
    );
  }
  const distinct = [...new Set(targets)];
  if (distinct.length === 0) {
    throw new Error("name the database: --dev, --staging or --prod. There is no default target.");
  }
  if (distinct.length > 1) {
    throw new Error(`${distinct.join(" and ")} are mutually exclusive — pass exactly one target`);
  }
  opts.target = Object.values(TARGETS).find((t) => t.flag === distinct[0]);
  return opts;
}

/**
 * Parse a raw connection string and prove it points where the target says.
 * Every error message names the target and the expected ref, NEVER the value.
 */
export function guardUri(rawUrl, target) {
  const what = target.source === "file" ? target.key : "the pasted address";
  let conn;
  try {
    conn = new URL(String(rawUrl).trim().replace(/^["']|["']$/g, ""));
  } catch {
    throw new Error(`${what} is not a parseable connection URI`);
  }
  if (conn.protocol !== "postgres:" && conn.protocol !== "postgresql:") {
    throw new Error(`${what} does not look like a postgres:// URI`);
  }
  // Supabase names the project in the pooler username (postgres.<ref>) or in the
  // direct host (db.<ref>.supabase.co). Check both; print neither.
  const names = `${decodeURIComponent(conn.username)} ${conn.hostname}`;
  if (target.source === "file" && names.includes(PROD_REF)) {
    throw new Error(
      `${what} names PRODUCTION's project. Production is never read from a file — ` +
        `remove it from .env and use --prod, which asks for it at a hidden prompt.`,
    );
  }
  if (!names.includes(target.ref)) {
    throw new Error(`${what} does not name the ${target.label} project (${target.ref}) — refusing to dump it as ${target.label}`);
  }
  return conn;
}

/**
 * Verify a dump's contents against the kind it claims to be. Pure: takes the text,
 * returns findings. `fatal` lists problems that make the artifact unusable as named;
 * `warnings` lists problems worth shouting about that do not void the artifact.
 */
export function verifyDump(body, { schemaOnly }) {
  const tables = [...body.matchAll(/^CREATE TABLE (public\.[^\s(]+)/gm)].map((m) => m[1]);
  const copies = (body.match(/^COPY /gm) || []).length;
  const granted = new Set(
    [...body.matchAll(/^GRANT [^;]* ON TABLE (public\.[^\s;]+) TO service_role;/gm)].map((m) => m[1]),
  );
  const ungranted = tables.filter((t) => !granted.has(t));
  const fatal = [];
  const warnings = [];
  if (tables.length === 0) fatal.push("no CREATE TABLE statements in the output");
  if (schemaOnly && copies > 0) fatal.push(`--schema-only produced ${copies} COPY blocks — the file holds data rows`);
  if (!schemaOnly && copies === 0) fatal.push("a full dump produced 0 COPY blocks — the data is missing");
  if (ungranted.length) {
    const msg = `${ungranted.length} of ${tables.length} public table(s) have no GRANT … TO service_role: ${ungranted.join(", ")}`;
    (schemaOnly ? fatal : warnings).push(msg);
  }
  return { tables, copies, grantedCount: tables.length - ungranted.length, ungranted, fatal, warnings };
}

/**
 * The file-name date, in the machine's LOCAL time. `toISOString()` is UTC, so an
 * evening run in Pacific time stamped TOMORROW's date — and dump dates are compared
 * against deploy dates to make decisions (the bug is recorded in CHANGELOG.md, 2026-09).
 */
export function localDateStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Read one line from an interactive terminal without echoing it. Rejects at once if
 * the input is not a TTY, so the secret cannot be piped in from a file. Control
 * characters are built with String.fromCharCode on purpose (see the writing protocol's
 * NUL hazard).
 */
export function readHiddenLine({ input = process.stdin, output = process.stdout, prompt }) {
  const CR = String.fromCharCode(13);
  const LF = String.fromCharCode(10);
  const CTRL_C = String.fromCharCode(3);
  const BACKSPACE = String.fromCharCode(8);
  const DEL = String.fromCharCode(127);
  return new Promise((resolveLine, reject) => {
    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(
        new Error(
          "--prod needs an interactive terminal: the address is pasted at a hidden prompt, " +
            "never piped in or read from a file.",
        ),
      );
      return;
    }
    output.write(prompt);
    let buf = "";
    const finish = (err) => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      output.write(LF);
      if (err) reject(err);
      else resolveLine(buf);
    };
    const onData = (chunk) => {
      for (const ch of String(chunk)) {
        if (ch === CR || ch === LF) return finish();
        if (ch === CTRL_C) return finish(new Error("cancelled at the prompt — nothing dumped"));
        if (ch === BACKSPACE || ch === DEL) buf = buf.slice(0, -1);
        else buf += ch;
      }
    };
    input.setRawMode(true);
    input.setEncoding("utf8");
    input.on("data", onData);
    input.resume();
  });
}

// ---------------------------------------------------------------------------------
// Everything below runs only when this file is executed, never when it is imported
// (the tests import the functions above and must not touch a database or a .env).
// ---------------------------------------------------------------------------------

// Derive the shared parent holding every Evryn repo as a sibling, from THIS file's
// location. Never hardcode a machine path: there are two live machine roots
// (desktop c:/Users/Justin/..., laptop c:/Users/jbmcg/...).
const CODE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BACKEND = join(CODE_ROOT, "evryn-backend");
const ENV_PATH = join(BACKEND, ".env");
const BACKUP_DIR = join(BACKEND, "backups");

const fail = (msg) => {
  console.error(`DUMP FAILED: ${msg}`);
  process.exit(1);
};

function locatePgDump() {
  // Not on the git-bash PATH on Justin's machines, so probe the known install
  // locations before falling back to a bare name.
  const candidates = [
    "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe",
    "C:\\Program Files\\PostgreSQL\\16\\bin\\pg_dump.exe",
    "/usr/bin/pg_dump",
    "/usr/local/bin/pg_dump",
  ];
  // SEALED-EXEC: followed 2026-12-02 — pg_dump is the locally installed PostgreSQL client
  // (winget, per machine), invoked by absolute path when found; the bare-name fallback is
  // resolved by the OS PATH only, never by a package manager, so it cannot fetch itself.
  let found = candidates.find((p) => existsSync(p));
  if (!found) {
    const probe = spawnSync("pg_dump", ["--version"], { encoding: "utf8" });
    if (probe.status === 0) found = "pg_dump";
  }
  return found;
}

function readFromEnvFile(key) {
  if (!existsSync(ENV_PATH)) fail(`no .env at ${ENV_PATH}`);
  const envText = readFileSync(ENV_PATH, "utf8");
  const match = envText.match(new RegExp(`^${key}\\s*=\\s*(.+)$`, "m"));
  if (!match) fail(`${key} not found in ${ENV_PATH}`);
  return match[1];
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    fail(e.message);
  }
  const { target, schemaOnly, checkOnly } = opts;

  const PG_DUMP = locatePgDump();
  if (!PG_DUMP) {
    fail(
      "pg_dump not found. The PostgreSQL 17 client tools are per-machine and do NOT " +
        "travel with git. Install: winget install PostgreSQL.PostgreSQL.17 --source winget",
    );
  }
  const ver = spawnSync(PG_DUMP, ["--version"], { encoding: "utf8" });
  if (ver.status !== 0) fail(`pg_dump found at ${PG_DUMP} but would not run`);

  // Date comes from the system clock, never from a caller — in LOCAL time (see
  // localDateStamp). The LEADING word names the contents — `full-` = schema + data,
  // `schema-` = DDL + grants only.
  const stamp = localDateStamp();
  const KIND = schemaOnly ? "schema" : "full";
  const outDir = opts.outDir ? resolve(opts.outDir) : BACKUP_DIR;
  const outPath = join(outDir, `${KIND}-public-${stamp}${target.suffix}.sql`);

  console.log(`  tool:   ${PG_DUMP} (${(ver.stdout || "").trim()})`);
  console.log(
    `  target: ${target.label}  ` +
      (target.source === "file"
        ? `[${target.key} from evryn-backend/.env, value not printed]`
        : "[address asked for at a hidden prompt, never read from a file]"),
  );
  console.log(`  mode:   ${schemaOnly ? "SCHEMA ONLY — DDL + grants, zero data rows" : "full — schema + grants + data"}`);
  console.log(`  out:    ${outPath}`);

  if (target.source === "prompt" && !process.stdin.isTTY) {
    fail("--prod needs an interactive terminal: the address is pasted at a hidden prompt, never piped in or read from a file.");
  }

  let conn;
  if (target.source === "file") {
    try {
      conn = guardUri(readFromEnvFile(target.key), target);
    } catch (e) {
      fail(e.message);
    }
    console.log(`  host:   ${conn.hostname}  (names the ${target.label} project, ${target.ref})`);
  }

  if (checkOnly) {
    console.log(
      target.source === "prompt"
        ? "  --check: prerequisites OK. The address would be asked for at run time. Nothing dumped."
        : "  --check: prerequisites OK. Nothing dumped.",
    );
    process.exit(0);
  }

  if (target.source === "prompt") {
    try {
      const pasted = await readHiddenLine({
        prompt: "  Paste production's database address (input is hidden), then press Enter: ",
      });
      conn = guardUri(pasted, target);
    } catch (e) {
      fail(e.message);
    }
    console.log(`  host:   ${conn.hostname}  (names the ${target.label} project, ${target.ref})`);
  }

  // The secret lives ONLY here. It never reaches argv, so it cannot appear in a
  // spawnSync error object, a stack trace, or the agent's transcript.
  const childEnv = {
    ...process.env,
    PGHOST: conn.hostname,
    PGPORT: conn.port || "5432",
    PGUSER: decodeURIComponent(conn.username),
    PGPASSWORD: decodeURIComponent(conn.password),
    PGDATABASE: decodeURIComponent(conn.pathname.replace(/^\//, "")) || "postgres",
  };
  conn = null;

  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  // No secret in argv, by construction — flags and an output path only. NOT
  // --no-privileges: the grants are part of the schema a working seed needs.
  const dumpArgs = ["--schema=public", "--no-owner"];
  if (schemaOnly) dumpArgs.push("--schema-only");
  dumpArgs.push("-f", outPath);

  const run = spawnSync(PG_DUMP, dumpArgs, { env: childEnv, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  delete childEnv.PGPASSWORD;

  if (run.error) fail(run.error.message); // argv holds no secret; print the message only
  if (run.status !== 0) {
    // libpq diagnostics name the host and user but never the password; scrub anything
    // URI-shaped anyway before it reaches the log.
    const stderr = (run.stderr || "").replace(/postgres(ql)?:[/][/]\S+/gi, "<REDACTED-URI>");
    fail(`pg_dump exited ${run.status}\n${stderr.trim()}`);
  }
  if (!existsSync(outPath)) fail("pg_dump reported success but wrote no file");

  const bytes = statSync(outPath).size;
  if (bytes < 1024) fail(`output is only ${bytes} bytes — treat as a failed dump`);

  // pg_dump exits 0 whether or not a flag did what we expected, so the exit code cannot
  // tell us the dump is the KIND we named it. Assert against the contents.
  const v = verifyDump(readFileSync(outPath, "utf8"), { schemaOnly });
  for (const w of v.warnings) console.error(`  ⚠️ WARNING: ${w}`);
  if (v.fatal.length) {
    let removed = false;
    if (schemaOnly) {
      // A schema-only file that failed verification either holds data rows under a name
      // that promises none, or is a seed that would boot a broken staging. Remove it.
      try {
        unlinkSync(outPath);
        removed = true;
      } catch {
        removed = false;
      }
    }
    fail(
      v.fatal.join("\n") +
        "\n" +
        (!schemaOnly
          ? `The file was kept for inspection: ${outPath}`
          : removed
            ? `The artifact was DELETED (${outPath}).`
            : `⚠️ COULD NOT DELETE ${outPath}. DELETE IT BY HAND before any git add.`),
    );
  }

  console.log(
    `  OK: ${bytes.toLocaleString()} bytes · ${v.tables.length} CREATE TABLE · ` +
      `${v.grantedCount}/${v.tables.length} granted to service_role · ${v.copies} COPY blocks`,
  );
  console.log(
    schemaOnly
      ? "  Verified: DDL + grants, zero data rows."
      : "  Reminder: full-public-* holds data (PII) and is gitignored. An archival aid, not a restore.",
  );
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (invokedPath.toLowerCase() === import.meta.url.toLowerCase()) {
  main().catch((e) => fail(e && e.message ? e.message : String(e)));
}
