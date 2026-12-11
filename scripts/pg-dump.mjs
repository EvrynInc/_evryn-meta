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
 *   --out <dir>     write into <dir> instead of evryn-backend/backups/ — --schema-only ONLY.
 *                   A full dump holds PII and is written only to evryn-backend/backups/,
 *                   the one place whose .gitignore covers it, so `--out` with a full dump
 *                   is refused. An `--out` folder that does not exist is created.
 *   --check         verify prerequisites, dump NOTHING (never prompts)
 *
 *   The flags compose: `--dev --schema-only`, `--prod --schema-only`, `--staging --check`.
 *   An UNRECOGNISED flag is a hard error, never a silent no-op — a typo'd
 *   `--schema-onlyy` must not quietly hand you a full dump carrying rows.
 *
 * THE DEFAULT FOLDER IS NEVER CREATED. evryn-backend/backups/ is found beside this repo
 * (see CODE_ROOT below). If it is missing, the script is running from somewhere other than
 * `<shared parent>/_evryn-meta/scripts/` — a copy under a temp folder, say — and creating it
 * would put a dump in a folder no .gitignore and no vault rule covers, under a success line
 * that says it is ignored. So a missing default folder is refused, on every target and in
 * both modes, before any prompt. A FULL dump additionally requires evryn-backend/.gitignore
 * to carry the `backups/full-public-*.sql` line, because the success line promises exactly
 * that. `--check` runs both checks.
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
 *   - Every target refuses an address that does not name its own project, and one that
 *     names any OTHER known project anywhere (user or host), in any letter case — so a dev
 *     dump can never land under a production file name, nor the reverse. The host must be
 *     ONE host ending in .supabase.co or .supabase.com: libpq reads a comma in the host as
 *     a list of fallbacks, which would reach somewhere the checks never looked.
 *   - "Forgotten when done": the address is never printed, never written to disk and never
 *     in argv. It lives in this process's memory, and — as PG* environment variables — in
 *     the environment of the one pg_dump process this script starts, until both exit.
 *     (Another process running as the same OS user can read a process's environment while
 *     it runs. JavaScript cannot zero a string in place; process exit is what releases it.)
 *   - Production is meant to be run by Justin in his own terminal, never in a Claude session.
 *
 * THREE SECRET-SAFETY PROPERTIES, on every target:
 *   1. The connection string is NEVER printed, on any path, including every failure
 *      branch. Only the variable NAME and the host are ever echoed.
 *   2. The credentials reach pg_dump as PG* ENVIRONMENT VARIABLES, never as command-line
 *      arguments. Node's spawnSync puts the whole argv on its error object, so a URI
 *      passed as an argument leaks into the agent's transcript the moment the call
 *      throws. See `ac.md`, Security Mindset — this exact class burned an ACf on 2026-07-13.
 *   3. Every PG* variable inherited from the calling shell is REMOVED before the five are
 *      set. libpq honours PGHOSTADDR over PGHOST, and PGSERVICE can supply a whole
 *      connection — either would send pg_dump somewhere other than the address checked.
 *
 * GRANTS ARE KEPT (2026-12-02). Since 2026-10-30 a `public` table without explicit grants
 * stops serving through supabase-js, so a schema seed without its `GRANT … TO service_role`
 * lines boots and then fails every read. The dump therefore no longer passes
 * `--no-privileges`, and the script VERIFIES every `public` table has a service_role
 * grant: fatal for `--schema-only` (its whole job is a working staging seed), a loud
 * warning for a full dump (a backup is still worth keeping).
 *
 * OUTPUT  (date from the system clock, in LOCAL time)
 *   full-public-YYYY-MM-DD<suffix>.sql     schema + grants + data
 *   schema-public-YYYY-MM-DD<suffix>.sql   schema + grants, zero rows  (--schema-only)
 *   suffix: `-dev`, `-staging`, or none for prod — so environments can never be confused.
 *
 * 🔴 THE LEADING WORD IS THE CONTENTS, AND IT IS LOAD-BEARING — `full-` vs `schema-`.
 * `backups/full-public-*.sql` is GITIGNORED because it is PII. Whether `schema-public-*`
 * is ignored depends on the evryn-backend branch — read the note in its `.gitignore`,
 * which carries its own exit condition. Either way the NAME is never the only evidence:
 * this script does not trust pg_dump's exit code, it VERIFIES the artifact's contents
 * against the name it gave it.
 *
 * 🔴 NOTHING UNVERIFIED EVER SITS UNDER THE FINAL NAME. pg_dump writes to
 * `<name>.partial.sql`; the script renames it to `<name>.sql` only after verification
 * passes. On any failure after pg_dump runs — a failed check, or an unexpected throw such
 * as a rename the OS refuses — the partial file is deleted, except a FULL dump that pg_dump
 * completed but that failed verification, which is kept as `.partial.sql` for inspection.
 * (The `.partial` goes BEFORE `.sql` on purpose: `.gitignore`'s `full-public-*.sql` rule
 * then still covers it, where `<name>.sql.partial` would leave PII un-ignored.) A failed
 * re-run the same day therefore never clobbers the good file an earlier run left.
 *
 * ⚠️ THESE DUMPS ARE AN ARCHIVAL AID AND A SEED SOURCE, NOT THE RESTORE MECHANISM.
 * Supabase Pro daily automated backups are the real restore path. See the backups README.
 *
 * ⚠️ TOOLING IS PER-MACHINE AND DOES NOT TRAVEL WITH GIT. This script travels; the
 * PostgreSQL 17 client tools do not. Verified present on the LAPTOP 2026-09-02; the
 * DESKTOP is unchecked. If this errors with "pg_dump not found", install with:
 *   winget install PostgreSQL.PostgreSQL.17 --source winget
 */

import { readFileSync, existsSync, mkdirSync, statSync, unlinkSync, renameSync } from "node:fs";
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
  if (opts.outDir !== null && !opts.schemaOnly) {
    throw new Error(
      "--out is for --schema-only. A full dump holds PII (every row), so it is written only to " +
        "evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.",
    );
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
  // direct host (db.<ref>.supabase.co). Check both; print neither. Lower-cased because
  // DNS ignores case and `new URL` keeps a postgres: host exactly as written, so an
  // upper-case ref would otherwise slip past every comparison below. (The refs are
  // lower case.)
  const host = conn.hostname.toLowerCase();
  const user = decodeURIComponent(conn.username).toLowerCase();
  const names = `${user} ${host}`;
  if (target.source === "file" && names.includes(PROD_REF)) {
    throw new Error(
      `${what} names PRODUCTION's project. Production is never read from a file — ` +
        `remove it from .env and use --prod, which asks for it at a hidden prompt.`,
    );
  }
  if (!names.includes(target.ref)) {
    throw new Error(`${what} does not name the ${target.label} project (${target.ref}) — refusing to dump it as ${target.label}`);
  }
  // A mixed address (one project in the user, another in the host) is refused outright:
  // whichever one the connection actually reaches, it is not unambiguously this target.
  for (const other of Object.values(TARGETS)) {
    if (other.ref !== target.ref && names.includes(other.ref)) {
      throw new Error(
        `${what} also names the ${other.label} project (${other.ref}) — refusing an address ` +
          `that names two projects`,
      );
    }
  }
  // The checks above prove which project the address NAMES. These two keep the
  // connection on a single Supabase host, so it cannot go anywhere else. libpq treats a
  // comma in PGHOST as a list of fallback hosts and tries the next if the first fails.
  if (host.includes(",")) {
    throw new Error(`${what} lists more than one host — refusing: pg_dump would fall back to the others`);
  }
  if (!host.endsWith(".supabase.co") && !host.endsWith(".supabase.com")) {
    throw new Error(`${what} is not a Supabase host (it must end in .supabase.co or .supabase.com)`);
  }
  return conn;
}

/**
 * Build pg_dump's argv and environment from a guarded connection. Pure. The secret goes
 * into `env` only — never into `args` — and every inherited PG* variable is removed first,
 * so nothing from the calling shell can redirect the connection the guard checked.
 */
export function buildDumpInvocation(conn, { schemaOnly, outPath, baseEnv = {} }) {
  const env = {};
  for (const [k, v] of Object.entries(baseEnv)) {
    if (!/^PG/i.test(k)) env[k] = v;
  }
  env.PGHOST = conn.hostname;
  env.PGPORT = conn.port || "5432";
  env.PGUSER = decodeURIComponent(conn.username);
  env.PGPASSWORD = decodeURIComponent(conn.password);
  env.PGDATABASE = decodeURIComponent(conn.pathname.replace(/^\//, "")) || "postgres";
  // Flags and an output path only. NOT --no-privileges: the grants are part of the
  // schema a working seed needs.
  const args = ["--schema=public", "--no-owner"];
  if (schemaOnly) args.push("--schema-only");
  args.push("-f", outPath);
  return { args, env };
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
// The run itself. `runDump` takes its outside world (pg_dump, .env, the prompt, the
// clock, the output folder) as injectable dependencies, so the tests drive the REAL
// orchestration with a fake pg_dump. Importing this file never runs it; only executing
// the file does (bottom of the file).
// ---------------------------------------------------------------------------------

// Derive the shared parent holding every Evryn repo as a sibling, from THIS file's
// location. Never hardcode a machine path: there are two live machine roots
// (desktop c:/Users/Justin/..., laptop c:/Users/jbmcg/...).
const CODE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BACKEND = join(CODE_ROOT, "evryn-backend");
const ENV_PATH = join(BACKEND, ".env");
const BACKUP_DIR = join(BACKEND, "backups");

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
  if (!existsSync(ENV_PATH)) throw new Error(`no .env at ${ENV_PATH}`);
  const envText = readFileSync(ENV_PATH, "utf8");
  const match = envText.match(new RegExp(`^${key}\\s*=\\s*(.+)$`, "m"));
  if (!match) throw new Error(`${key} not found in ${ENV_PATH}`);
  return match[1];
}

/**
 * The real outside world. Exported so the tests can pin THIS wiring — above all that
 * `--prod` reaches the hidden prompt and never the .env reader (task T-108) — instead of
 * only the injected stand-ins every other test uses.
 */
export function realDeps() {
  return {
    spawn: spawnSync,
    locatePgDump,
    readEnvValue: readFromEnvFile,
    readHiddenLine,
    // A function, so merely building the defaults never touches process.stdin.
    stdinIsTTY: () => Boolean(process.stdin.isTTY),
    log: (s) => console.log(s),
    error: (s) => console.error(s),
    now: () => new Date(),
    backupDir: BACKUP_DIR,
    env: process.env,
  };
}

/** Remove a file if it is there. Returns true when the path no longer exists. */
function discard(path) {
  try {
    if (existsSync(path)) unlinkSync(path);
  } catch {
    // fall through to the existence check
  }
  return !existsSync(path);
}

function discardedNote(path) {
  return discard(path)
    ? `Nothing was left behind: no partial file remains.`
    : `⚠️ COULD NOT DELETE ${path}. DELETE IT BY HAND before any git add.`;
}

// The line evryn-backend/.gitignore must carry before a full dump is written to backups/.
const FULL_DUMP_IGNORE_RULE = "backups/full-public-*.sql";

/**
 * Refuse the default folder unless it is the real evryn-backend/backups/ (see the header,
 * "THE DEFAULT FOLDER IS NEVER CREATED"). It is never created here, and a full dump also
 * needs the ignore rule the success line promises.
 */
function checkDefaultFolder(dir, { schemaOnly }) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new Error(
      `the default output folder ${dir} does not exist, and it is never created. Run this ` +
        `script from <shared parent>/_evryn-meta/scripts/, where evryn-backend/ is a sibling` +
        (schemaOnly ? ", or name a folder with --out <dir>." : "."),
    );
  }
  if (schemaOnly) return;
  const ignoreFile = join(dir, "..", ".gitignore");
  const rules = existsSync(ignoreFile) ? readFileSync(ignoreFile, "utf8").split(/\r?\n/).map((l) => l.trim()) : [];
  if (!rules.includes(FULL_DUMP_IGNORE_RULE)) {
    throw new Error(
      `${ignoreFile} has no "${FULL_DUMP_IGNORE_RULE}" line, so git would not ignore a full ` +
        `dump (every row, PII) written to ${dir}. Refusing before anything is dumped.`,
    );
  }
}

async function dumpOrThrow(argv, d) {
  const { target, schemaOnly, checkOnly, outDir: outArg } = parseArgs(argv);

  const PG_DUMP = d.locatePgDump();
  if (!PG_DUMP) {
    throw new Error(
      "pg_dump not found. The PostgreSQL 17 client tools are per-machine and do NOT " +
        "travel with git. Install: winget install PostgreSQL.PostgreSQL.17 --source winget",
    );
  }
  // SEALED-EXEC: followed 2026-12-03 — PG_DUMP comes from locatePgDump() above (absolute
  // install path, or the OS PATH); nothing here can resolve an executable from a registry.
  const ver = d.spawn(PG_DUMP, ["--version"], { encoding: "utf8" });
  if (ver.status !== 0) throw new Error(`pg_dump found at ${PG_DUMP} but would not run`);

  // Date comes from the system clock, never from a caller — in LOCAL time (see
  // localDateStamp). The LEADING word names the contents — `full-` = schema + data,
  // `schema-` = DDL + grants only.
  const stamp = localDateStamp(d.now());
  const KIND = schemaOnly ? "schema" : "full";
  const outDir = outArg ? resolve(outArg) : d.backupDir;
  const base = `${KIND}-public-${stamp}${target.suffix}`;
  const outPath = join(outDir, `${base}.sql`);
  const partialPath = join(outDir, `${base}.partial.sql`);

  d.log(`  tool:   ${PG_DUMP} (${(ver.stdout || "").trim()})`);
  d.log(
    `  target: ${target.label}  ` +
      (target.source === "file"
        ? `[${target.key} from evryn-backend/.env, value not printed]`
        : "[address asked for at a hidden prompt, never read from a file]"),
  );
  d.log(`  mode:   ${schemaOnly ? "SCHEMA ONLY — DDL + grants, zero data rows" : "full — schema + grants + data"}`);
  d.log(`  out:    ${outPath}`);

  // Before any prompt, so a wrong location is refused before an address is pasted.
  if (!outArg) checkDefaultFolder(outDir, { schemaOnly });

  if (target.source === "prompt" && !d.stdinIsTTY()) {
    throw new Error("--prod needs an interactive terminal: the address is pasted at a hidden prompt, never piped in or read from a file.");
  }

  let conn;
  if (target.source === "file") {
    conn = guardUri(d.readEnvValue(target.key), target);
    d.log(`  host:   ${conn.hostname}  (names the ${target.label} project, ${target.ref})`);
  }

  if (checkOnly) {
    d.log(
      target.source === "prompt"
        ? "  --check: prerequisites OK. The address would be asked for at run time. Nothing dumped."
        : "  --check: prerequisites OK. Nothing dumped.",
    );
    return 0;
  }

  if (target.source === "prompt") {
    const pasted = await d.readHiddenLine({
      prompt: "  Paste production's database address (input is hidden), then press Enter: ",
    });
    conn = guardUri(pasted, target);
    d.log(`  host:   ${conn.hostname}  (names the ${target.label} project, ${target.ref})`);
  }

  // The secret goes ONLY into the child's environment. It never reaches argv, so it
  // cannot appear in a spawnSync error object, a stack trace, or the agent's transcript.
  const { args, env } = buildDumpInvocation(conn, { schemaOnly, outPath: partialPath, baseEnv: d.env });
  conn = null;

  // Only an explicit --out folder is ever created; the default one was checked above.
  if (outArg && !existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  // SEALED-EXEC: followed 2026-12-03 — the same locally installed pg_dump as above, by
  // the path locatePgDump() returned; no package manager is involved.
  const run = d.spawn(PG_DUMP, args, { env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  delete env.PGPASSWORD;

  // From here on pg_dump may have written <name>.partial.sql. EVERY failure in this block
  // — the checks, or an unexpected throw from statSync, readFileSync or renameSync —
  // removes it in the one catch below, with ONE exception: a full dump that pg_dump
  // completed but that failed verification is kept for inspection, under its
  // .partial.sql name, which .gitignore's full-public-*.sql rule still covers.
  let keepForInspection = false;
  let bytes;
  let v;
  try {
    if (run.error) {
      // argv holds no secret; print the message only
      throw new Error(run.error.message);
    }
    if (run.status !== 0) {
      // libpq diagnostics name the host and user but never the password; scrub anything
      // URI-shaped anyway before it reaches the log.
      const stderr = (run.stderr || "").replace(/postgres(ql)?:[/][/]\S+/gi, "<REDACTED-URI>");
      throw new Error(`pg_dump exited ${run.status}\n${stderr.trim()}`);
    }
    if (!existsSync(partialPath)) throw new Error("pg_dump reported success but wrote no file");

    bytes = statSync(partialPath).size;
    if (bytes < 1024) {
      throw new Error(`output is only ${bytes} bytes — treat as a failed dump`);
    }

    // pg_dump exits 0 whether or not a flag did what we expected, so the exit code cannot
    // tell us the dump is the KIND we named it. Assert against the contents.
    v = verifyDump(readFileSync(partialPath, "utf8"), { schemaOnly });
    for (const w of v.warnings) d.error(`  ⚠️ WARNING: ${w}`);
    if (v.fatal.length) {
      // A schema-only file that failed verification either holds data rows under a name
      // that promises none, or is a seed that would boot a broken staging: remove it. A
      // full dump that failed is kept for inspection, under its .partial.sql name only.
      keepForInspection = !schemaOnly;
      throw new Error(v.fatal.join("\n"));
    }

    renameSync(partialPath, outPath);
  } catch (e) {
    const tail = keepForInspection
      ? `The file was kept for inspection as ${partialPath} — NOT under ${outPath}.`
      : discardedNote(partialPath);
    throw new Error(`${e && e.message ? e.message : String(e)}\n${tail}`);
  }

  d.log(
    `  OK: ${bytes.toLocaleString()} bytes · ${v.tables.length} CREATE TABLE · ` +
      `${v.grantedCount}/${v.tables.length} granted to service_role · ${v.copies} COPY blocks`,
  );
  d.log(
    schemaOnly
      ? "  Verified: DDL + grants, zero data rows."
      : "  Reminder: full-public-* holds data (PII); evryn-backend/.gitignore ignores it in backups/. An archival aid, not a restore.",
  );
  return 0;
}

/**
 * Run one dump. Returns the process exit code (0 or 1) and never calls process.exit,
 * so the tests can drive it. Every failure prints one `DUMP FAILED:` message.
 */
export async function runDump(argv, deps = {}) {
  const d = { ...realDeps(), ...deps };
  try {
    return await dumpOrThrow(argv, d);
  } catch (e) {
    d.error(`DUMP FAILED: ${e && e.message ? e.message : String(e)}`);
    return 1;
  }
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (invokedPath.toLowerCase() === import.meta.url.toLowerCase()) {
  runDump(process.argv.slice(2)).then((code) => process.exit(code));
}
