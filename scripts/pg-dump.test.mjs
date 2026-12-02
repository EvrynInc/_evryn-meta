// Unit tests for scripts/pg-dump.mjs — run with:  node --test scripts/pg-dump.test.mjs
//
// These import the pure functions only. Importing pg-dump.mjs never runs its main(), so
// no test touches a database, a .env, or pg_dump. Fake connection strings below are
// built from the real project refs (not secrets) and an obviously fake password.

import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { parseArgs, guardUri, verifyDump, readHiddenLine, localDateStamp, TARGETS, PROD_REF } from "./pg-dump.mjs";

const FAKE_PW = "not-a-real-password-7731";
const pooler = (ref) => `postgresql://postgres.${ref}:${FAKE_PW}@aws-0-us-west-2.pooler.supabase.com:5432/postgres`;
const direct = (ref) => `postgresql://postgres:${FAKE_PW}@db.${ref}.supabase.co:5432/postgres`;
const throwsWithout = (fn, re) =>
  assert.throws(fn, (e) => {
    assert.match(e.message, re);
    assert.ok(!e.message.includes(FAKE_PW), "an error message must never carry the password");
    return true;
  });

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

test("guardUri: quoted values are accepted; junk is refused without echoing it", () => {
  assert.ok(guardUri(`"${pooler(TARGETS.dev.ref)}"`, TARGETS.dev));
  throwsWithout(() => guardUri(`not a uri ${FAKE_PW}`, TARGETS.dev), /not a parseable connection URI/);
  throwsWithout(() => guardUri(`https://x:${FAKE_PW}@db.${TARGETS.dev.ref}.supabase.co/`, TARGETS.dev), /postgres:\/\//);
});

// ---------------------------------------------------------------------------------
// verifyDump — the check that pins "grants kept, no rows" (task step 4)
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

test("localDateStamp: a late-evening local time keeps its own date", () => {
  // Built from local-time parts, so the expected answer holds in any timezone. On a
  // machine west of UTC (Justin's: Pacific), a UTC implementation returns the 3rd here.
  assert.equal(localDateStamp(new Date(2026, 11, 2, 23, 30)), "2026-12-02");
  assert.equal(localDateStamp(new Date(2026, 0, 5, 0, 15)), "2026-01-05");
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

test("readHiddenLine: returns the typed line, applies backspace, and echoes none of it", async () => {
  const { input, output, written } = fakeTty();
  const p = readHiddenLine({ input, output, prompt: "PROMPT: " });
  input.emit("data", "secr");
  input.emit("data", "x" + String.fromCharCode(127) + "et" + String.fromCharCode(13));
  assert.equal(await p, "secret");
  assert.deepEqual(written, ["PROMPT: ", String.fromCharCode(10)], "only the prompt and a newline are written");
  assert.deepEqual(input.rawModes, [true, false], "raw mode is switched on, then restored");
  assert.equal(input.listenerCount("data"), 0, "the listener is removed");
});

test("readHiddenLine: Ctrl+C cancels", async () => {
  const { input, output } = fakeTty();
  const p = readHiddenLine({ input, output, prompt: "" });
  input.emit("data", "abc" + String.fromCharCode(3));
  await assert.rejects(p, /cancelled/);
});

test("readHiddenLine: a non-terminal input (a pipe or a file) is refused before anything is read", async () => {
  const { input, output, written } = fakeTty();
  input.isTTY = false;
  await assert.rejects(readHiddenLine({ input, output, prompt: "P: " }), /needs an interactive terminal/);
  assert.deepEqual(written, [], "no prompt is shown");
});
