// QC-P5b mutation runner. Runs ONLY inside the sandbox worktree passed as argv[2].
// Each mutation: apply a literal string replacement, PROVE it applied (occurrence
// counts before/after), run the named suite(s), record exit + PASS/FAIL counts,
// restore with `git checkout -- <file>`, PROVE restored. Baseline before and after.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SBX = process.argv[2];
if (!SBX || !/qcp5b-sbx/.test(SBX)) { console.error("refusing: not the sandbox"); process.exit(2); }

const runSuite = (suite) => {
  const r = spawnSync(process.execPath, ["--import", "tsx", join("tests", suite)], { cwd: SBX, encoding: "utf8", timeout: 120000 });
  const out = (r.stdout || "") + (r.stderr || "");
  const pass = (out.match(/^\s*PASS\s/gm) || []).length;
  const fail = (out.match(/^\s*FAIL\s/gm) || []).length;
  return { exit: r.status, pass, fail, failLines: out.split(/\r?\n/).filter((l) => /^\s*FAIL\s/.test(l)).slice(0, 4) };
};
const count = (s, needle) => s.split(needle).length - 1;
const git = (...a) => spawnSync("git", a, { cwd: SBX, encoding: "utf8" });

const SUITES = ["test-function-grant-verdict.ts", "test-staging-seed-derivation.ts"];
const lines = [];
const log = (s) => { lines.push(s); console.log(s); };

const baseline = (label) => {
  for (const s of SUITES) { const r = runSuite(s); log(`BASELINE-${label} ${s}: exit=${r.exit} pass=${r.pass} fail=${r.fail}`); }
};

const M = [
  // verdict module (fix 4b)
  ["V1 no built-in PUBLIC when no role-wide row", "scripts/function-grant-verdict.mjs", '    grantees.add("PUBLIC");\n', "", "test-function-grant-verdict.ts"],
  ["V2 schema rows leak across schemas", "scripts/function-grant-verdict.mjs", "if (r.schema === schema && r.grantee", "if (r.grantee", "test-function-grant-verdict.ts"],
  ["V3 other roles' rows leak in", "scripts/function-grant-verdict.mjs", "const mine = rows.filter((r) => r.role === role);", "const mine = rows;", "test-function-grant-verdict.ts"],
  ["V4 service_role requirement dropped", "scripts/function-grant-verdict.mjs", '  if (!g.has("service_role")) problems.push', '  if (false) problems.push', "test-function-grant-verdict.ts"],
  ["V5 empty role-wide row treated as absent", "scripts/function-grant-verdict.mjs", "if (roleWide.length === 0) {", "if (roleWide.filter((r) => r.grantee).length === 0) {", "test-function-grant-verdict.ts"],
  ["V6 PUBLIC not a problem", "scripts/function-grant-verdict.mjs", 'for (const bad of ["PUBLIC", "anon", "authenticated"])', 'for (const bad of ["anon", "authenticated"])', "test-function-grant-verdict.ts"],
  ["V7 CONSTANT: ALL_SCHEMAS sentinel changed (census SQL still emits '<all schemas>')", "scripts/function-grant-verdict.mjs", 'export const ALL_SCHEMAS = "<all schemas>";', 'export const ALL_SCHEMAS = "<ALL>";', "test-function-grant-verdict.ts"],
  ["V8 privilege filter dropped on role-wide rows", "scripts/function-grant-verdict.mjs", 'for (const r of roleWide) if (r.grantee && r.privilege === "EXECUTE")', 'for (const r of roleWide) if (r.grantee)', "test-function-grant-verdict.ts"],
  // runbook §6 (shape mutations of the documented derivation)
  ["C1 delete edit 1 from §6", "docs/staging-runbook.md", "1. **Comment out `CREATE SCHEMA public;`.**", "1. **(removed)**", "test-staging-seed-derivation.ts"],
  ["C2 INVERT edit 2's direction in §6", "docs/staging-runbook.md", "**Change `CREATE FUNCTION public.rls_auto_enable()` to `CREATE OR REPLACE FUNCTION public.rls_auto_enable()`.**", "**Change `CREATE OR REPLACE FUNCTION public.rls_auto_enable()` to `CREATE FUNCTION public.rls_auto_enable()`.**", "test-staging-seed-derivation.ts"],
  ["C3 edit 3 told to delete the FOR ROLE postgres lines too", "docs/staging-runbook.md", "Keep the `FOR ROLE postgres` lines.", "Delete the `FOR ROLE postgres` lines too.", "test-staging-seed-derivation.ts"],
  ["C4 edit 1 told to comment out the wrong statement", "docs/staging-runbook.md", "The schema already exists on staging, so the statement fails. The 07-07 file reads", "Also comment out every `CREATE FUNCTION`. The 07-07 file reads", "test-staging-seed-derivation.ts"],
  ["C5 delete the 'exactly the two differences' claim", "docs/staging-runbook.md", "Edits 1 and 2 are exactly the two differences between the 07-07 raw dump and its `-apply` file (`git diff --no-index`). ", "", "test-staging-seed-derivation.ts"],
  ["C6 delete the fix-4b dump-defaults note", "docs/staging-runbook.md", "**The dump carries prod's default privileges as they are when it is taken.**", "", "test-staging-seed-derivation.ts"],
];

log(`sandbox HEAD ${git("rev-parse", "HEAD").stdout.trim()}  dirty=[${git("status", "--porcelain").stdout.trim()}]`);
baseline("BEFORE");
for (const [name, file, from, to, suite] of M) {
  const p = join(SBX, file);
  const orig = readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const before = count(orig, from);
  if (before !== 1) { log(`${name}: NOT APPLIED (needle count ${before}) — skipped`); continue; }
  writeFileSync(p, orig.replace(from, to));
  const now = readFileSync(p, "utf8");
  const applied = count(now, from) === 0 || (to.includes(from));
  const diffStat = git("diff", "--numstat", "--", file).stdout.trim();
  const r = runSuite(suite);
  git("checkout", "--", file);
  const restored = git("status", "--porcelain", "--", file).stdout.trim() === "";
  const verdict = r.exit === 0 && r.fail === 0 ? "GREEN (survived)" : "RED (caught)";
  log(`${name} [${file}] applied=${applied} numstat=[${diffStat}] -> ${suite}: exit=${r.exit} pass=${r.pass} fail=${r.fail} => ${verdict}; restored=${restored}`);
  for (const fl of r.failLines) log(`    ${fl.trim()}`);
}
baseline("AFTER");
log(`sandbox dirty after=[${git("status", "--porcelain").stdout.trim()}]`);
writeFileSync(process.argv[3], lines.join("\n") + "\n");
