#!/usr/bin/env node
// QCA1 Gate 2 probe P4: the ledger rule and the commit-msg hook against shapes the suite does not
// carry. Pure-function parts read the REAL evryn-team-workspace ledgers READ-ONLY; hook parts run in
// the builder's scratch Code/ (drafted hooks copied by fixture-code.mjs).
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p4-ledger-rule-shapes.mjs [<real evryn-team-workspace>]
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder, appendAboveCanary, SCRIPTS_DIR, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';
import { buildCode, TEAM_LEDGER } from '../../../../../scripts/sync/test/fixture-code.mjs';
import { checkGrows } from '../../../../../scripts/sync/lib/ledger.mjs';

const R = recorder('P4 ledger rule and commit-msg hook: shapes');
const real = process.argv[2] || path.resolve(SCRIPTS_DIR, '..', '..', 'evryn-team-workspace');

// ---- A. F2 (a correction plus an append, T15's own case) at the REAL ledgers' sizes ----
const draft = fs.readFileSync(path.join(SCRIPTS_DIR, 'sync', 'draft', 'evryn-team-workspace.gitattributes.draft'), 'utf8');
const files = gitOk(real, ['ls-files']).split(/\r?\n/).filter(Boolean);
const scr = mkScratch('p4attr'); gitOk(scr, ['init', '-q', '-b', 'main']); fs.writeFileSync(path.join(scr, '.gitattributes'), draft);
const ca = git(scr, ['check-attr', '-z', '--stdin', 'merge'], { input: files.join('\0') + '\0' }).stdout.split('\0');
const ledgers = []; for (let k = 0; k + 2 < ca.length; k += 3) if (ca[k + 2] === 'appendonly') ledgers.push(ca[k]);
R.note(`real ledgers (read-only, HEAD ${gitOk(real, ['rev-parse', '--short', 'HEAD'])}): ${ledgers.length}`);
let refusedHonest = 0;
const rows = [];
for (const f of ledgers) {
  const text = gitOk(real, ['show', `HEAD:${f}`]) + '\n';
  const L = text.split('\n');
  const ci = L.lastIndexOf(CANARY) >= 0 ? L.lastIndexOf(CANARY) : L.length - 1;
  const fixAt = Math.min(5, ci - 1);
  const edited = [...L]; edited[fixAt] = edited[fixAt] + ' (typo fixed)';
  edited.splice(ci, 0, '- a new entry appended today');
  const t0 = Date.now();
  const g = checkGrows(text, edited.join('\n'));
  rows.push({ f, lines: L.length, ok: g.ok, ms: Date.now() - t0, reason: g.reason });
  if (!g.ok) refusedHonest++;
}
rows.sort((a, b) => b.lines - a.lines);
for (const x of rows.slice(0, 8)) R.note(`  ${x.lines} lines  ok=${x.ok}  ${x.ms} ms  ${x.f}  (${x.reason})`);
R.note(`honest "one correction near the top + one append" refused in ${refusedHonest} of ${ledgers.length} real ledgers`);
// Where is the cliff? A synthetic ledger of N entries, the same honest edit.
let cliff = null;
for (const N of [500, 1000, 1500, 1900, 1990, 2000, 2010, 2100, 3000, 5000]) {
  const L = ['# Log', ...Array.from({ length: N }, (_, k) => `- entry ${k}`), CANARY, ''];
  const e = [...L]; e[2] += ' fixed'; e.splice(L.length - 2, 0, '- appended');
  const g = checkGrows(L.join('\n'), e.join('\n'));
  R.note(`  synthetic ${N}-entry ledger, one correction at the top + one append: ok=${g.ok} (${g.reason})`);
  if (!g.ok && cliff === null) cliff = N;
}
R.t('P4.1 FINDING CHECK: F2\'s own honest case (one correction + one append) is REFUSED once a ledger passes ~2,000 lines (MAX_CELLS)', cliff !== null && cliff <= 2100, `cliff at ${cliff}`);
{ // and the same edit split across two commits passes (the workaround a seat would need)
  const L = ['# Log', ...Array.from({ length: 3000 }, (_, k) => `- entry ${k}`), CANARY, ''];
  const c1 = [...L]; c1[2] += ' fixed';
  const c2 = [...c1]; c2.splice(c1.length - 2, 0, '- appended');
  R.t('P4.2 ...while the same two edits as two separate commits each pass', checkGrows(L.join('\n'), c1.join('\n')).ok && checkGrows(c1.join('\n'), c2.join('\n')).ok);
}
// trailing newline dropped
{
  const g = checkGrows(`# L\n- a\n${CANARY}\n`, `# L\n- a\n- b\n${CANARY}`);
  R.note(`append that also drops the final newline: ok=${g.ok} (${g.reason})`);
  R.t('P4.3 RECORDED: an append whose writer drops the file\'s final newline is refused as "a line was deleted"', !g.ok, g.reason);
}

// ---- B. The hook: the standup override, the refusal message, and attributes ----
const base = mkScratch('p4hooks');
const { dirs } = buildCode(base);
const t = dirs['evryn-team-workspace'];
const lp = path.join(t, TEAM_LEDGER);
// B1. The refusal message prints the exact trailer that gets the rewrite through.
write(lp, `# Ledger (accidental whole-file Write)\n- only my entry\n\n${CANARY}\n`);
let r = git(t, ['commit', '-m', 'oops', '--', TEAM_LEDGER]);
const printed = (r.out.match(/^\s+(Ledger-Rewrite: .+)$/m) || [])[1];
R.note(`refusal prints: ${printed}`);
r = git(t, ['commit', '-m', 'oops', '-m', printed || 'none', '--', TEAM_LEDGER]);
R.t('P4.4 FINDING CHECK: copying the trailer the refusal message prints commits an ACCIDENTAL rewrite (entries lost), no standup involved', r.status === 0 && !gitOk(t, ['show', `HEAD:${TEAM_LEDGER}`]).includes('first entry'), r.out);
// B2. The allow-list names a protocol, not paths: a standup trailer sanctions rewriting ANY ledger.
const logPath = 'shared/projects/helm/2026/check-in-logs/2026.12.10-check-in-log.md';
write(path.join(t, logPath), `# Check-in Log\n- 09:00 entry\n- 10:00 entry\n- 11:00 entry\n- 12:00 entry\n${CANARY}\n`);
gitOk(t, ['add', logPath]); gitOk(t, ['commit', '-q', '-m', 'log', '--', logPath]);
write(path.join(t, logPath), `# Check-in Log (rebuilt)\n${CANARY}\n`);
r = git(t, ['commit', '-m', 'rebuild log', '--', logPath]);
R.t('P4.5a a check-in log rewrite without a trailer is refused', r.status !== 0, r.out);
r = git(t, ['commit', '-m', 'rebuild log', '-m', `Ledger-Rewrite: ${logPath} (standup-protocol)`, '--', logPath]);
R.t('P4.5 FINDING CHECK: "standup-protocol" also sanctions wiping a CHECK-IN LOG (not path-scoped to current-state.md)', r.status === 0, r.out);
// B3. The trailer can sit in the body as a trailer block? (interpret-trailers needs the last paragraph)
write(lp, `# rebuilt again\n${CANARY}\n`);
r = git(t, ['commit', '-m', `subject\n\nLedger-Rewrite: ${TEAM_LEDGER} (standup-protocol)\n\nlater paragraph`, '--', TEAM_LEDGER]);
R.note(`trailer NOT in the last paragraph: exit ${r.status} (expected refused: interpret-trailers reads only the trailer block)`);
R.t('P4.6 a trailer outside the final trailer block does not count', r.status !== 0, r.out);
gitOk(t, ['checkout', '--', TEAM_LEDGER]);
// B4. Working-tree .gitattributes judges a by-path commit: an UNCOMMITTED attribute edit turns the check off.
const ga = path.join(t, '.gitattributes'); const gaKeep = fs.readFileSync(ga, 'utf8');
appendAboveCanary(lp, '- an entry'); gitOk(t, ['commit', '-q', '-m', 'e', '--', TEAM_LEDGER]);
fs.writeFileSync(ga, gaKeep.split(/\r?\n/).filter((l) => !l.startsWith('shared/current-state/')).join('\n'));
write(lp, `# wiped\n${CANARY}\n`);
r = git(t, ['commit', '-m', 'wipe', '--', TEAM_LEDGER]);
R.t('P4.7 FINDING CHECK: with .gitattributes edited but NOT committed, a by-path ledger wipe passes (check-attr reads the working tree, not the commit)', r.status === 0, r.out);
fs.writeFileSync(ga, gaKeep);
// B5. A nested .gitattributes with merge=union (or -merge) un-ledgers the file for hook AND watcher locks.
appendAboveCanary(lp, '- restore');
write(path.join(t, 'shared', 'current-state', '.gitattributes'), 'current-state.md merge=union\n');
gitOk(t, ['add', 'shared/current-state/.gitattributes']);
const attr = gitOk(t, ['check-attr', 'merge', '--', TEAM_LEDGER]);
R.note(`check-attr with a nested merge=union line: ${attr}`);
R.t('P4.8 RECORDED: a nested `merge=union` line silently un-ledgers current-state.md (no grows-only check, no watcher lock, and union merges interleave a rewrite with an append, T8)', /merge: union/.test(attr), attr);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
