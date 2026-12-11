// Unit tests for scripts/pg-dump.mjs — run with:  node --test scripts/pg-dump.test.mjs
//
// These never touch a database, a .env, or a real pg_dump. Importing pg-dump.mjs never
// runs it. The pure functions are tested directly; the run itself (runDump) is driven
// end to end with a FAKE pg_dump and fake .env/prompt, writing only into a fresh folder
// under the OS temp directory. Fake connection strings are built from the real project
// refs (not secrets) and an obviously fake password.
//
// The tests of the REAL wiring (realDeps) run with every .env access intercepted (see
// watchEnvFiles): the interceptor records the attempt and never reads the file, so even a
// mutated script under test cannot read a real .env.

import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs, { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import {
  parseArgs,
  guardUri,
  buildDumpInvocation,
  verifyDump,
  readHiddenLine,
  localDateStamp,
  runDump,
  realDeps,
  TARGETS,
  PROD_REF,
} from "./pg-dump.mjs";

const FAKE_PW = "not-a-real-password-7731";
const pooler = (ref) => `postgresql://postgres.${ref}:${FAKE_PW}@aws-0-us-west-2.pooler.supabase.com:5432/postgres`;
const direct = (ref) => `postgresql://postgres:${FAKE_PW}@db.${ref}.supabase.co:5432/postgres`;
const throwsWithout = (fn, re) =>
  assert.throws(fn, (e) => {
    assert.match(e.message, re);
    assert.ok(!e.message.includes(FAKE_PW), "an error message must never carry the password");
    return true;
  });

// A test that would HANG if its guard were removed gets its own timeout, so a broken
// guard shows up red instead of stalling the suite.
const BOUNDED = { timeout: 2000 };

// ---------------------------------------------------------------------------------
// parseArgs — no default target, nothing silently ignored
// ---------------------------------------------------------------------------------

test("parseArgs: no target is an error — the tool never defaults to production", () => {
  assert.throws(() => parseArgs([]), /no default target/);
  assert.throws(() => parseArgs(["--schema-only"]), /no default target/);
  assert.throws(() => parseArgs(["--check"]), /no default target/);
});

test("parseArgs: each target, and the flags compose", () => {
  assert.equal(parseArgs(["--dev"]).target, TARGETS.dev);
  assert.equal(parseArgs(["--staging"]).target, TARGETS.staging);
  assert.equal(parseArgs(["--prod"]).target, TARGETS.prod);
  const o = parseArgs(["--prod", "--schema-only", "--check", "--out", "C:/scratch"]);
  assert.deepEqual(
    { label: o.target.label, schemaOnly: o.schemaOnly, checkOnly: o.checkOnly, outDir: o.outDir },
    { label: "prod", schemaOnly: true, checkOnly: true, outDir: "C:/scratch" },
  );
});

test("parseArgs: two targets, unknown flags, and a bare --out are all fatal", () => {
  assert.throws(() => parseArgs(["--dev", "--prod"]), /mutually exclusive/);
  assert.throws(() => parseArgs(["--dev", "--staging"]), /mutually exclusive/);
  assert.throws(() => parseArgs(["--dev", "--schema-onlyy"]), /unrecognised argument\(s\): --schema-onlyy/);
  assert.throws(() => parseArgs(["--dev", "--out"]), /--out needs a directory/);
  assert.throws(() => parseArgs(["--dev", "--out", "--schema-only"]), /--out needs a directory/);
  assert.throws(() => parseArgs(["--dev", "--out", "a", "--out", "b"]), /--out given twice/);
});

test("parseArgs: --out with a FULL dump is refused — PII goes only where .gitignore covers it", () => {
  for (const t of ["--dev", "--staging", "--prod"]) {
    assert.throws(() => parseArgs([t, "--out", "C:/scratch"]), /--out is for --schema-only/);
  }
  assert.equal(parseArgs(["--dev", "--schema-only", "--out", "C:/scratch"]).outDir, "C:/scratch");
});

test("the prod target is the only one that prompts; the file targets are dev and staging", () => {
  assert.deepEqual(
    Object.values(TARGETS).map((t) => [t.label, t.source]),
    [["dev", "file"], ["staging", "file"], ["prod", "prompt"]],
  );
  assert.equal(TARGETS.prod.key, undefined, "prod has no .env key to read");
});

// ---------------------------------------------------------------------------------
// guardUri — production is unreachable by reading a file, and addresses match targets
// ---------------------------------------------------------------------------------

test("guardUri: a file target holding production's address is refused (pooler and direct)", () => {
  throwsWithout(() => guardUri(pooler(PROD_REF), TARGETS.dev), /names PRODUCTION's project/);
  throwsWithout(() => guardUri(direct(PROD_REF), TARGETS.staging), /names PRODUCTION's project/);
});

test("guardUri: each target accepts its own project and refuses another's", () => {
  assert.equal(guardUri(pooler(TARGETS.dev.ref), TARGETS.dev).hostname, "aws-0-us-west-2.pooler.supabase.com");
  assert.ok(guardUri(direct(TARGETS.staging.ref), TARGETS.staging));
  assert.ok(guardUri(pooler(PROD_REF), TARGETS.prod));
  throwsWithout(() => guardUri(pooler(TARGETS.dev.ref), TARGETS.prod), /does not name the prod project/);
  throwsWithout(() => guardUri(pooler(TARGETS.staging.ref), TARGETS.dev), /does not name the dev project/);
});

test("guardUri: an address naming two projects (user one, host another) is refused for every target", () => {
  const mixed = (userRef, hostRef) =>
    `postgresql://postgres.${userRef}:${FAKE_PW}@db.${hostRef}.supabase.co:5432/postgres`;
  throwsWithout(() => guardUri(mixed(PROD_REF, TARGETS.dev.ref), TARGETS.prod), /also names the dev project/);
  throwsWithout(() => guardUri(mixed(TARGETS.dev.ref, PROD_REF), TARGETS.prod), /also names the dev project/);
  throwsWithout(() => guardUri(mixed(TARGETS.dev.ref, TARGETS.staging.ref), TARGETS.dev), /also names the staging project/);
  throwsWithout(() => guardUri(mixed(TARGETS.staging.ref, TARGETS.dev.ref), TARGETS.staging), /also names the dev project/);
});

test("guardUri: refs are compared in any letter case — an upper-case ref still names its project", () => {
  const dev = TARGETS.dev.ref;
  // dev user + production's ref upper-cased in the host, read from a file
  throwsWithout(
    () => guardUri(`postgresql://postgres.${dev}:${FAKE_PW}@db.${PROD_REF.toUpperCase()}.supabase.co:5432/postgres`, TARGETS.dev),
    /names PRODUCTION's project/,
  );
  // production user + dev's ref upper-cased in the host, at the prompt
  throwsWithout(
    () => guardUri(`postgresql://postgres.${PROD_REF}:${FAKE_PW}@DB.${dev.toUpperCase()}.SUPABASE.CO:5432/postgres`, TARGETS.prod),
    /also names the dev project/,
  );
  // dev user with production's ref upper-cased inside the USERNAME
  throwsWithout(
    () => guardUri(`postgresql://postgres.${dev}.${PROD_REF.toUpperCase()}:${FAKE_PW}@aws-0-us-west-2.pooler.supabase.com:5432/postgres`, TARGETS.dev),
    /names PRODUCTION's project/,
  );
  // an upper-case host naming the target's OWN project is still accepted
  assert.ok(guardUri(`postgresql://postgres:${FAKE_PW}@DB.${dev.toUpperCase()}.SUPABASE.CO:5432/postgres`, TARGETS.dev));
});

test("guardUri: the host must be ONE Supabase host, for every target", () => {
  for (const t of Object.values(TARGETS)) {
    const user = `postgres.${t.ref}`;
    const at = (host) => `postgresql://${user}:${FAKE_PW}@${host}:5432/postgres`;
    throwsWithout(() => guardUri(at("evil.example"), t), /not a Supabase host/);
    throwsWithout(() => guardUri(at("evilsupabase.com"), t), /not a Supabase host/);
    // libpq reads a comma as a fallback list, in either order
    throwsWithout(() => guardUri(at("aws-0-us-west-2.pooler.supabase.com,evil.example"), t), /more than one host/);
    throwsWithout(() => guardUri(at("evil.example,aws-0-us-west-2.pooler.supabase.com"), t), /more than one host/);
    // both real Supabase shapes pass: the pooler (.com) and the direct host (.co)
    assert.ok(guardUri(at("aws-0-us-west-2.pooler.supabase.com"), t));
    assert.ok(guardUri(direct(t.ref), t));
  }
});

test("guardUri: quoted values are accepted; junk is refused without echoing it", () => {
  assert.ok(guardUri(`"${pooler(TARGETS.dev.ref)}"`, TARGETS.dev));
  throwsWithout(() => guardUri(`not a uri ${FAKE_PW}`, TARGETS.dev), /not a parseable connection URI/);
  throwsWithout(() => guardUri(`https://x:${FAKE_PW}@db.${TARGETS.dev.ref}.supabase.co/`, TARGETS.dev), /postgres:\/\//);
});

// ---------------------------------------------------------------------------------
// buildDumpInvocation — what pg_dump is actually handed
// ---------------------------------------------------------------------------------

test("buildDumpInvocation: exact argv (grants kept, no secret), secret only in env, inherited PG* removed", () => {
  const conn = guardUri(pooler(TARGETS.dev.ref), TARGETS.dev);
  const baseEnv = { PATH: "keep-me", PGHOSTADDR: "10.9.9.9", PGSERVICE: "elsewhere", pgpassfile: "x", PGSSLMODE: "disable" };
  for (const schemaOnly of [true, false]) {
    const { args, env } = buildDumpInvocation(conn, { schemaOnly, outPath: "OUT.partial.sql", baseEnv });
    assert.deepEqual(
      args,
      schemaOnly
        ? ["--schema=public", "--no-owner", "--schema-only", "-f", "OUT.partial.sql"]
        : ["--schema=public", "--no-owner", "-f", "OUT.partial.sql"],
    );
    for (const a of args) {
      assert.ok(!a.includes(FAKE_PW) && !/postgres(ql)?:\/\//i.test(a), `argv must carry no secret: ${a}`);
    }
    assert.deepEqual(env, {
      PATH: "keep-me",
      PGHOST: "aws-0-us-west-2.pooler.supabase.com",
      PGPORT: "5432",
      PGUSER: `postgres.${TARGETS.dev.ref}`,
      PGPASSWORD: FAKE_PW,
      PGDATABASE: "postgres",
    });
  }
  assert.equal(baseEnv.PGHOSTADDR, "10.9.9.9", "the caller's environment is not mutated");
});

// ---------------------------------------------------------------------------------
// verifyDump — the check that pins "grants kept, no rows"
// ---------------------------------------------------------------------------------

const DDL = [
  "CREATE TABLE public.users (",
  "    id uuid NOT NULL",
  ");",
  "CREATE TABLE public.messages (",
  "    id uuid NOT NULL",
  ");",
].join("\n");
const GRANTS = [
  "GRANT ALL ON TABLE public.users TO anon;",
  "GRANT ALL ON TABLE public.users TO service_role;",
  "GRANT ALL ON TABLE public.messages TO service_role;",
].join("\n");
const COPY = "COPY public.users (id) FROM stdin;\n\\.";

test("verifyDump (schema-only): DDL + service_role grants + no COPY passes", () => {
  const v = verifyDump(`${DDL}\n${GRANTS}\n`, { schemaOnly: true });
  assert.deepEqual(v.fatal, []);
  assert.deepEqual(v.tables, ["public.users", "public.messages"]);
  assert.equal(v.grantedCount, 2);
  assert.equal(v.copies, 0);
});

test("verifyDump (schema-only): a dump with NO grants (the --no-privileges shape) is fatal", () => {
  const v = verifyDump(`${DDL}\n`, { schemaOnly: true });
  assert.equal(v.fatal.length, 1);
  assert.match(v.fatal[0], /2 of 2 public table\(s\) have no GRANT … TO service_role: public\.users, public\.messages/);
});

test("verifyDump (schema-only): one table missing its service_role grant is named", () => {
  const onlyAnon = "GRANT ALL ON TABLE public.users TO service_role;\nGRANT ALL ON TABLE public.messages TO anon;";
  const v = verifyDump(`${DDL}\n${onlyAnon}\n`, { schemaOnly: true });
  assert.deepEqual(v.ungranted, ["public.messages"]);
  assert.equal(v.fatal.length, 1);
});

test("verifyDump (schema-only): a COPY block is fatal even with grants", () => {
  const v = verifyDump(`${DDL}\n${GRANTS}\n${COPY}\n`, { schemaOnly: true });
  assert.match(v.fatal.join("\n"), /--schema-only produced 1 COPY blocks/);
});

test("verifyDump (full): missing grants WARN but do not void the backup; missing data is fatal", () => {
  const noGrants = verifyDump(`${DDL}\n${COPY}\n`, { schemaOnly: false });
  assert.deepEqual(noGrants.fatal, []);
  assert.equal(noGrants.warnings.length, 1);
  const noData = verifyDump(`${DDL}\n${GRANTS}\n`, { schemaOnly: false });
  assert.match(noData.fatal.join("\n"), /0 COPY blocks/);
});

test("verifyDump: no CREATE TABLE at all is fatal in both modes", () => {
  assert.match(verifyDump("-- empty\n", { schemaOnly: true }).fatal.join("\n"), /no CREATE TABLE/);
  assert.match(verifyDump(`${COPY}\n`, { schemaOnly: false }).fatal.join("\n"), /no CREATE TABLE/);
});

// ---------------------------------------------------------------------------------
// localDateStamp — the file name carries the LOCAL date, not UTC's
// ---------------------------------------------------------------------------------

test("localDateStamp: the local date wins over UTC's, on both sides of UTC, on any machine", () => {
  // The test sets the process timezone itself (Node honours a runtime change to TZ), so it
  // discriminates on a UTC machine too. Each instant is chosen so that UTC's date differs.
  const saved = process.env.TZ;
  try {
    process.env.TZ = "America/Los_Angeles";
    const evening = new Date(Date.UTC(2026, 11, 3, 7, 30)); // 23:30 on the 2nd in Pacific; UTC says the 3rd
    assert.equal(evening.getHours(), 23, "precondition: the TZ change took effect");
    assert.equal(localDateStamp(evening), "2026-12-02");

    process.env.TZ = "Asia/Tokyo";
    const morning = new Date(Date.UTC(2026, 11, 2, 20, 0)); // 05:00 on the 3rd in Tokyo; UTC says the 2nd
    assert.equal(morning.getHours(), 5, "precondition: the TZ change took effect");
    assert.equal(localDateStamp(morning), "2026-12-03");
  } finally {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  }
});

// ---------------------------------------------------------------------------------
// readHiddenLine — never echoes, refuses a non-terminal
// ---------------------------------------------------------------------------------

function fakeTty() {
  const input = new EventEmitter();
  input.isTTY = true;
  input.rawModes = [];
  input.setRawMode = (on) => input.rawModes.push(on);
  input.setEncoding = () => {};
  input.resume = () => {};
  input.pause = () => {};
  const written = [];
  const output = { write: (s) => written.push(s) };
  return { input, output, written };
}

test("readHiddenLine: returns the typed line, applies backspace, and echoes none of it", BOUNDED, async () => {
  const { input, output, written } = fakeTty();
  const p = readHiddenLine({ input, output, prompt: "PROMPT: " });
  input.emit("data", "secr");
  input.emit("data", "x" + String.fromCharCode(127) + "et" + String.fromCharCode(13));
  assert.equal(await p, "secret");
  assert.deepEqual(written, ["PROMPT: ", String.fromCharCode(10)], "only the prompt and a newline are written");
  assert.deepEqual(input.rawModes, [true, false], "raw mode is switched on, then restored");
  assert.equal(input.listenerCount("data"), 0, "the listener is removed");
});

test("readHiddenLine: Ctrl+C cancels", BOUNDED, async () => {
  const { input, output } = fakeTty();
  const p = readHiddenLine({ input, output, prompt: "" });
  input.emit("data", "abc" + String.fromCharCode(3));
  await assert.rejects(p, /cancelled/);
});

test("readHiddenLine: a non-terminal input (a pipe or a file) is refused before anything is read", BOUNDED, async () => {
  const { input, output, written } = fakeTty();
  input.isTTY = false;
  await assert.rejects(readHiddenLine({ input, output, prompt: "P: " }), /needs an interactive terminal/);
  assert.deepEqual(written, [], "no prompt is shown");
});

// ---------------------------------------------------------------------------------
// runDump — the real orchestration, driven with a fake pg_dump
// ---------------------------------------------------------------------------------

const PAD = `\n-- ${"padding so the file clears the 1 KB floor ".repeat(30)}\n`;
const BODY = {
  schemaOk: `${DDL}\n${GRANTS}\n${PAD}`,
  schemaNoGrants: `${DDL}\n${PAD}`,
  schemaWithRows: `${DDL}\n${GRANTS}\n${COPY}\n${PAD}`,
  fullOk: `${DDL}\n${GRANTS}\n${COPY}\n${PAD}`,
  fullNoGrants: `${DDL}\n${COPY}\n${PAD}`,
  fullNoRows: `${DDL}\n${GRANTS}\n${PAD}`,
  tiny: `${DDL}\n${GRANTS}\n`,
};

/**
 * A fake pg_dump. Records every call (copying env at call time, before the script
 * deletes PGPASSWORD), writes `body` to the -f path, and exits with `status`.
 */
function fakePgDump({ body, status = 0, stderr = "", error } = {}) {
  const calls = [];
  const spawn = (cmd, args, opts = {}) => {
    calls.push({ cmd, args: [...args], env: opts.env ? { ...opts.env } : undefined });
    if (args[0] === "--version") return { status: 0, stdout: "pg_dump (PostgreSQL) 17.6\n" };
    const out = args[args.indexOf("-f") + 1];
    if (body !== undefined) writeFileSync(out, body);
    // `error` is how spawnSync reports a child it could not run to completion
    // (killed, timed out, output over maxBuffer) — possibly after it wrote a file.
    if (error) return { error: new Error(error), status: null };
    return { status, stderr };
  };
  const dumpCalls = () => calls.filter((c) => c.args[0] !== "--version");
  return { spawn, calls, dumpCalls };
}

/**
 * A scratch world: a fake evryn-backend (`root`) holding `backups/` (the output folder,
 * `dir`) and a .gitignore carrying the full-dump rule, plus a fake .env, a fake prompt
 * and captured output.
 */
function world({ pg, tty = true, pasted = pooler(PROD_REF) }) {
  const root = mkdtempSync(join(tmpdir(), "pgdump-test-"));
  const dir = join(root, "backups");
  mkdirSync(dir);
  writeFileSync(join(root, ".gitignore"), "node_modules/\nbackups/full-public-*.sql\n");
  const out = [];
  const err = [];
  const envReads = [];
  const prompts = [];
  const deps = {
    spawn: pg.spawn,
    locatePgDump: () => "fake-pg_dump",
    readEnvValue: (key) => {
      envReads.push(key);
      if (key === "SUPABASE_DB_URL_DEV") return pooler(TARGETS.dev.ref);
      if (key === "SUPABASE_DB_URL_STAGING") return pooler(TARGETS.staging.ref);
      throw new Error(`fake .env has no ${key}`);
    },
    readHiddenLine: async (opts) => {
      prompts.push(opts.prompt);
      return pasted;
    },
    stdinIsTTY: () => tty,
    log: (s) => out.push(s),
    error: (s) => err.push(s),
    now: () => new Date(2026, 11, 3, 9, 0),
    backupDir: dir,
    env: { PATH: "keep-me", PGHOSTADDR: "10.9.9.9", PGSERVICE: "elsewhere" },
  };
  const files = () => readdirSync(dir).sort();
  const transcript = () => [...out, ...err].join("\n");
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { root, dir, deps, out, err, envReads, prompts, files, transcript, cleanup };
}

test("runDump --dev --schema-only: lands the verified file under its final name, pg_dump handed no secret", async () => {
  const pg = fakePgDump({ body: BODY.schemaOk });
  const w = world({ pg });
  try {
    assert.equal(await runDump(["--dev", "--schema-only"], w.deps), 0, w.transcript());
    assert.deepEqual(w.files(), ["schema-public-2026-12-03-dev.sql"], "only the final file; no partial left");
    assert.equal(readFileSync(join(w.dir, "schema-public-2026-12-03-dev.sql"), "utf8"), BODY.schemaOk);
    assert.deepEqual(w.envReads, ["SUPABASE_DB_URL_DEV"]);
    const [dump] = pg.dumpCalls();
    assert.deepEqual(dump.args, ["--schema=public", "--no-owner", "--schema-only", "-f", join(w.dir, "schema-public-2026-12-03-dev.partial.sql")]);
    assert.ok(!dump.args.some((a) => a.includes(FAKE_PW) || /postgres(ql)?:\/\//i.test(a)), "no secret in argv");
    assert.equal(dump.env.PGPASSWORD, FAKE_PW, "the secret travels in the environment");
    assert.equal(dump.env.PGHOSTADDR, undefined, "an inherited PGHOSTADDR cannot redirect the connection");
    assert.equal(dump.env.PGSERVICE, undefined, "an inherited PGSERVICE cannot redirect the connection");
    assert.ok(!w.transcript().includes(FAKE_PW), "nothing printed carries the password");
  } finally {
    w.cleanup();
  }
});

test("runDump --dev (full): grants kept in argv, the file lands, the PII reminder prints", async () => {
  const pg = fakePgDump({ body: BODY.fullOk });
  const w = world({ pg });
  try {
    assert.equal(await runDump(["--dev"], w.deps), 0, w.transcript());
    assert.deepEqual(w.files(), ["full-public-2026-12-03-dev.sql"]);
    assert.deepEqual(pg.dumpCalls()[0].args, ["--schema=public", "--no-owner", "-f", join(w.dir, "full-public-2026-12-03-dev.partial.sql")]);
    assert.match(w.transcript(), /holds data \(PII\)/);
  } finally {
    w.cleanup();
  }
});

// The three ways a schema-only dump can fail AFTER pg_dump succeeds, asserted together
// so an asymmetry between them is visible on the page.
test("runDump --schema-only: a failed verification exits 1 and leaves NO file under any name", async () => {
  const cases = [
    { body: BODY.schemaNoGrants, why: /have no GRANT … TO service_role/ },
    { body: BODY.schemaWithRows, why: /COPY blocks — the file holds data rows/ },
    { body: `-- no tables\n${PAD}`, why: /no CREATE TABLE/ },
  ];
  for (const c of cases) {
    const pg = fakePgDump({ body: c.body });
    const w = world({ pg });
    try {
      assert.equal(await runDump(["--dev", "--schema-only"], w.deps), 1);
      assert.deepEqual(w.files(), [], `nothing may remain (${c.why})`);
      assert.match(w.err.join("\n"), c.why);
      assert.match(w.err.join("\n"), /DUMP FAILED:[\s\S]*Nothing was left behind/);
    } finally {
      w.cleanup();
    }
  }
});

test("runDump (full): missing grants WARN and the backup still lands; missing rows keep it only as .partial.sql", async () => {
  const warned = world({ pg: fakePgDump({ body: BODY.fullNoGrants }) });
  try {
    assert.equal(await runDump(["--dev"], warned.deps), 0);
    assert.deepEqual(warned.files(), ["full-public-2026-12-03-dev.sql"]);
    assert.match(warned.err.join("\n"), /WARNING: 2 of 2 public table\(s\) have no GRANT/);
  } finally {
    warned.cleanup();
  }
  const noRows = world({ pg: fakePgDump({ body: BODY.fullNoRows }) });
  try {
    assert.equal(await runDump(["--dev"], noRows.deps), 1);
    assert.deepEqual(noRows.files(), ["full-public-2026-12-03-dev.partial.sql"], "kept for inspection, never under the final name");
    assert.match(noRows.err.join("\n"), /kept for inspection/);
  } finally {
    noRows.cleanup();
  }
});

// The three ways pg_dump itself can fail, in both modes, asserted together.
test("runDump: pg_dump failing, killed, or writing under 1 KB leaves nothing under any name (both modes)", async () => {
  const failures = [
    { pg: () => fakePgDump({ body: "partial output", status: 1, stderr: "pg_dump: error: connection failed" }), why: /pg_dump exited 1/ },
    { pg: () => fakePgDump({ body: "partial output", error: "spawnSync fake-pg_dump ETIMEDOUT" }), why: /ETIMEDOUT/ },
    { pg: () => fakePgDump({ body: BODY.tiny }), why: /bytes — treat as a failed dump/ },
  ];
  for (const f of failures) {
    for (const argv of [["--dev", "--schema-only"], ["--dev"]]) {
      const w = world({ pg: f.pg() });
      try {
        assert.equal(await runDump(argv, w.deps), 1);
        assert.deepEqual(w.files(), [], `nothing may remain (${argv.join(" ")}, ${f.why})`);
        assert.match(w.err.join("\n"), f.why);
        assert.match(w.err.join("\n"), /Nothing was left behind/);
      } finally {
        w.cleanup();
      }
    }
  }
});

// A throw nobody planned for, AFTER pg_dump succeeded and verification passed: here the
// final name is held by a folder, so the rename fails. Both modes, asserted together.
test("runDump: an unexpected throw after pg_dump (a refused rename) still removes the partial (both modes)", async () => {
  for (const [argv, body, name] of [
    [["--dev", "--schema-only"], BODY.schemaOk, "schema-public-2026-12-03-dev"],
    [["--dev"], BODY.fullOk, "full-public-2026-12-03-dev"],
  ]) {
    const w = world({ pg: fakePgDump({ body }) });
    try {
      const blocker = join(w.dir, `${name}.sql`);
      mkdirSync(blocker);
      writeFileSync(join(blocker, "keep.txt"), "x");
      assert.equal(await runDump(argv, w.deps), 1, w.transcript());
      assert.deepEqual(w.files(), [`${name}.sql`], `no ${name}.partial.sql may remain`);
      assert.deepEqual(readdirSync(blocker), ["keep.txt"], "the folder holding the name is untouched");
      assert.match(w.err.join("\n"), /DUMP FAILED:[\s\S]*Nothing was left behind/);
    } finally {
      w.cleanup();
    }
  }
});

test("runDump: a failed re-run the same day does not touch the good file an earlier run left", async () => {
  const w = world({ pg: fakePgDump({ body: "half a dump", status: 1 }) });
  try {
    const earlier = join(w.dir, "schema-public-2026-12-03-dev.sql");
    writeFileSync(earlier, BODY.schemaOk);
    assert.equal(await runDump(["--dev", "--schema-only"], w.deps), 1);
    assert.deepEqual(w.files(), ["schema-public-2026-12-03-dev.sql"]);
    assert.equal(readFileSync(earlier, "utf8"), BODY.schemaOk, "the earlier good file is intact");
  } finally {
    w.cleanup();
  }
});

test("runDump: pg_dump's stderr is scrubbed of anything URI-shaped before it prints", async () => {
  const leak = `pg_dump: error: bad target ${pooler(TARGETS.dev.ref)}`;
  const w = world({ pg: fakePgDump({ body: "x", status: 1, stderr: leak }) });
  try {
    assert.equal(await runDump(["--dev", "--schema-only"], w.deps), 1);
    assert.ok(!w.transcript().includes(FAKE_PW), "the password never prints");
    assert.match(w.err.join("\n"), /<REDACTED-URI>/);
  } finally {
    w.cleanup();
  }
});

test("runDump --prod: never reads .env, asks at the prompt, and lands an unsuffixed file", async () => {
  const pg = fakePgDump({ body: BODY.schemaOk });
  const w = world({ pg });
  try {
    assert.equal(await runDump(["--prod", "--schema-only"], w.deps), 0, w.transcript());
    assert.deepEqual(w.envReads, [], "--prod must not read any .env value");
    assert.equal(w.prompts.length, 1, "the address is asked for exactly once");
    assert.deepEqual(w.files(), ["schema-public-2026-12-03.sql"]);
    assert.equal(pg.dumpCalls()[0].env.PGUSER, `postgres.${PROD_REF}`);
    assert.ok(!w.transcript().includes(FAKE_PW));
  } finally {
    w.cleanup();
  }
});

test("runDump --prod: a non-terminal is refused BEFORE any prompt or dump; --check never prompts", async () => {
  const pipe = world({ pg: fakePgDump({ body: BODY.schemaOk }), tty: false });
  try {
    assert.equal(await runDump(["--prod", "--schema-only"], pipe.deps), 1);
    assert.match(pipe.err.join("\n"), /needs an interactive terminal/);
    assert.equal(pipe.prompts.length, 0, "no prompt is shown");
    assert.deepEqual(pipe.envReads, []);
    assert.deepEqual(pipe.files(), []);
  } finally {
    pipe.cleanup();
  }
  const pgCheck = fakePgDump({ body: BODY.schemaOk });
  const check = world({ pg: pgCheck });
  try {
    assert.equal(await runDump(["--prod", "--schema-only", "--check"], check.deps), 0);
    assert.equal(check.prompts.length, 0, "--check never prompts");
    assert.deepEqual(check.envReads, []);
    assert.deepEqual(pgCheck.dumpCalls(), [], "--check dumps nothing");
  } finally {
    check.cleanup();
  }
});

test("runDump --prod: a pasted dev address is refused and nothing is dumped", async () => {
  const pg = fakePgDump({ body: BODY.schemaOk });
  const w = world({ pg, pasted: pooler(TARGETS.dev.ref) });
  try {
    assert.equal(await runDump(["--prod", "--schema-only"], w.deps), 1);
    assert.match(w.err.join("\n"), /does not name the prod project/);
    assert.deepEqual(pg.dumpCalls(), []);
    assert.deepEqual(w.files(), []);
    assert.ok(!w.transcript().includes(FAKE_PW));
  } finally {
    w.cleanup();
  }
});

// ---------------------------------------------------------------------------------
// The default folder — never created; a full dump also needs the ignore rule
// ---------------------------------------------------------------------------------

test("runDump: a missing default folder is refused and NOT created, before any prompt, .env read or dump", async () => {
  const argvs = [
    ["--prod"],
    ["--prod", "--schema-only"],
    ["--prod", "--schema-only", "--check"],
    ["--dev"],
    ["--dev", "--schema-only"],
    ["--staging", "--schema-only"],
  ];
  for (const argv of argvs) {
    const pg = fakePgDump({ body: argv.includes("--schema-only") ? BODY.schemaOk : BODY.fullOk });
    const w = world({ pg });
    try {
      // A checkout outside the shared parent: evryn-backend/backups/ is not beside it.
      const phantom = join(w.root, "not-the-shared-parent");
      w.deps.backupDir = join(phantom, "evryn-backend", "backups");
      assert.equal(await runDump(argv, w.deps), 1, argv.join(" "));
      assert.match(w.err.join("\n"), /default output folder .* does not exist, and it is never created/);
      assert.equal(existsSync(phantom), false, `nothing may be created (${argv.join(" ")})`);
      assert.equal(w.prompts.length, 0, "refused before the prompt");
      assert.deepEqual(w.envReads, [], "refused before .env is read");
      assert.deepEqual(pg.dumpCalls(), []);
    } finally {
      w.cleanup();
    }
  }
});

test("runDump (full): refused unless evryn-backend/.gitignore carries the full-public rule; schema-only does not need it", async () => {
  const refused = [
    { gitignore: null, why: "no .gitignore at all" },
    { gitignore: "node_modules/\nbackups/*.sql.err\n", why: "a .gitignore without the rule" },
    { gitignore: "# backups/full-public-*.sql\n", why: "the rule only inside a comment" },
  ];
  for (const c of refused) {
    const pg = fakePgDump({ body: BODY.fullOk });
    const w = world({ pg });
    try {
      if (c.gitignore === null) rmSync(join(w.root, ".gitignore"));
      else writeFileSync(join(w.root, ".gitignore"), c.gitignore);
      assert.equal(await runDump(["--prod"], w.deps), 1, c.why);
      assert.match(w.err.join("\n"), /has no "backups\/full-public-\*\.sql" line/, c.why);
      assert.equal(w.prompts.length, 0, "refused before the prompt");
      assert.deepEqual(pg.dumpCalls(), []);
      assert.deepEqual(w.files(), []);
    } finally {
      w.cleanup();
    }
  }
  // A Windows checkout's CRLF .gitignore still counts.
  const crlf = world({ pg: fakePgDump({ body: BODY.fullOk }) });
  try {
    writeFileSync(join(crlf.root, ".gitignore"), "node_modules/\r\nbackups/full-public-*.sql\r\n");
    assert.equal(await runDump(["--prod"], crlf.deps), 0, crlf.transcript());
    assert.deepEqual(crlf.files(), ["full-public-2026-12-03.sql"]);
  } finally {
    crlf.cleanup();
  }
  // Schema-only carries no rows, so it needs the folder but not the rule.
  const schema = world({ pg: fakePgDump({ body: BODY.schemaOk }) });
  try {
    rmSync(join(schema.root, ".gitignore"));
    assert.equal(await runDump(["--prod", "--schema-only"], schema.deps), 0, schema.transcript());
    assert.deepEqual(schema.files(), ["schema-public-2026-12-03.sql"]);
  } finally {
    schema.cleanup();
  }
});

test("runDump --schema-only --out: a missing --out folder IS created, and the file lands there", async () => {
  const pg = fakePgDump({ body: BODY.schemaOk });
  const w = world({ pg });
  try {
    const fresh = join(w.root, "scratch", "seed");
    assert.equal(await runDump(["--dev", "--schema-only", "--out", fresh], w.deps), 0, w.transcript());
    assert.deepEqual(readdirSync(fresh), ["schema-public-2026-12-03-dev.sql"]);
    assert.deepEqual(w.files(), [], "nothing in the default folder");
  } finally {
    w.cleanup();
  }
});

// ---------------------------------------------------------------------------------
// realDeps — the REAL wiring of the T-108 prompt, with every .env access intercepted
// ---------------------------------------------------------------------------------

/**
 * Run `fn` with every common sync file access to a file whose name starts with `.env`
 * intercepted, both here and inside pg-dump.mjs: syncBuiltinESMExports pushes the patched
 * functions into every module's named `node:fs` imports. An intercepted call is recorded
 * and answered as "no such file", so the real file is never read, even by a mutated
 * script. Returns fn's result and the paths seen.
 */
async function watchEnvFiles(fn) {
  const isEnv = (p) => typeof p !== "number" && basename(String(p)).startsWith(".env");
  const seen = [];
  const names = ["existsSync", "readFileSync", "statSync", "openSync", "accessSync"];
  const real = Object.fromEntries(names.map((n) => [n, fs[n]]));
  for (const n of names) {
    fs[n] = (p, ...rest) => {
      if (!isEnv(p)) return real[n](p, ...rest);
      seen.push(String(p));
      if (n === "existsSync") return false;
      throw Object.assign(new Error(`test: ${n} of a .env file was intercepted`), { code: "ENOENT" });
    };
  }
  syncBuiltinESMExports();
  try {
    return { result: await fn(), seen };
  } finally {
    Object.assign(fs, real);
    syncBuiltinESMExports();
  }
}

// These reach the REAL readHiddenLine on the real process.stdin, which the test runner
// gives a non-terminal. Run directly in a terminal they would sit at a real prompt.
const NEEDS_NON_TTY = process.stdin.isTTY ? "stdin is a terminal; run under node --test" : false;

test("realDeps: the prompt is readHiddenLine itself, and the .env reader really reaches .env (the instrument sees it)", async () => {
  assert.equal(realDeps().readHiddenLine, readHiddenLine, "--prod's prompt is the hidden-line reader");
  // The positive control for the next test: the REAL .env reader is seen by the
  // interceptor, so a silent result there means no .env access, not a blind instrument.
  const w = world({ pg: fakePgDump({ body: BODY.schemaOk }) });
  try {
    const { readEnvValue, readHiddenLine: fakePrompt, stdinIsTTY, ...rest } = w.deps;
    const { result, seen } = await watchEnvFiles(() => runDump(["--dev", "--schema-only", "--check"], rest));
    assert.equal(result, 1);
    assert.ok(seen.length > 0 && seen.every((p) => basename(p) === ".env"), `the real reader went for .env: ${seen.join(", ")}`);
    assert.match(w.err.join("\n"), /no \.env at/);
  } finally {
    w.cleanup();
  }
});

test("realDeps: --prod with the REAL prompt and REAL .env reader never touches a .env file, by any route (both modes)", { ...BOUNDED, skip: NEEDS_NON_TTY }, async () => {
  for (const argv of [["--prod", "--schema-only"], ["--prod"]]) {
    const pg = fakePgDump({ body: argv.includes("--schema-only") ? BODY.schemaOk : BODY.fullOk });
    const w = world({ pg });
    try {
      const { readEnvValue, readHiddenLine: fakePrompt, stdinIsTTY, ...rest } = w.deps;
      // Past the run's own terminal check, so the REAL prompt is reached. The runner's
      // stdin is not a terminal, so readHiddenLine refuses before reading anything.
      const { result, seen } = await watchEnvFiles(() => runDump(argv, { ...rest, stdinIsTTY: () => true }));
      assert.equal(result, 1, argv.join(" "));
      assert.deepEqual(seen, [], `--prod must never reach a .env file (${argv.join(" ")})`);
      assert.match(w.err.join("\n"), /needs an interactive terminal/);
      assert.deepEqual(pg.dumpCalls(), []);
      assert.deepEqual(w.files(), []);
    } finally {
      w.cleanup();
    }
  }
});

test("realDeps: the run's own terminal check reads the real stdin and refuses --prod before the prompt", { ...BOUNDED, skip: NEEDS_NON_TTY }, async () => {
  const pg = fakePgDump({ body: BODY.schemaOk });
  const w = world({ pg });
  try {
    // The recording fake prompt stays, so a call to it is visible; the TTY check is real.
    const { readEnvValue, stdinIsTTY, ...rest } = w.deps;
    const { result, seen } = await watchEnvFiles(() => runDump(["--prod", "--schema-only"], rest));
    assert.equal(result, 1);
    assert.match(w.err.join("\n"), /needs an interactive terminal/);
    assert.equal(w.prompts.length, 0, "refused by the run's own check, before the prompt is called");
    assert.deepEqual(seen, []);
    assert.deepEqual(pg.dumpCalls(), []);
  } finally {
    w.cleanup();
  }
});
