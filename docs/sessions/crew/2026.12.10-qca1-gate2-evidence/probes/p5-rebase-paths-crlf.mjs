#!/usr/bin/env node
// QCA1 Gate 2 probe P5: pre-rebase forms the suite does not drive; ledger paths with spaces and
// non-ASCII characters, and renames; a ledger STORED CRLF; through the drafted hooks in the
// builder's scratch Code/.
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p5-rebase-paths-crlf.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder, appendAboveCanary, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';
import { buildCode } from '../../../../../scripts/sync/test/fixture-code.mjs';

const R = recorder('P5 pre-rebase forms, ledger paths, CRLF-stored ledger');
const base = mkScratch('p5');
const { dirs, remotes } = buildCode(base);
const d = dirs['evryn-backend'];
let n = 0;
const commit = (f) => { write(path.join(d, f), `x ${++n}\n`); gitOk(d, ['add', f]); gitOk(d, ['commit', '-q', '-m', f, '--', f]); };
const first = (r) => (r.out.trim().split('\n').find((l) => /REFUSED|error|fatal|CANNOT|Successfully|up to date/i.test(l)) || r.out.trim().split('\n')[0] || '');

// ---- pre-rebase forms on an UNPUSHED lane branch that tracks origin/main ----
gitOk(d, ['checkout', '-q', '-b', 'lane', '--track', 'origin/main']);
commit('lane1.txt');
const other = path.join(base, 'other'); gitOk(base, ['clone', '-q', path.join(remotes, 'evryn-backend.git'), other]);
write(path.join(other, 'o.txt'), 'o\n'); gitOk(other, ['add', 'o.txt']); gitOk(other, ['-c', 'core.hooksPath=' + path.join(base, 'none'), 'commit', '-q', '-m', 'o', '--', 'o.txt']); gitOk(other, ['push', '-q', 'origin', 'main']);
gitOk(d, ['fetch', '-q']);
let r = git(d, ['rebase']);
R.note(`git rebase (no argument; upstream from tracking) on an unpushed lane: exit ${r.status} :: ${first(r)}`);
R.t('P5.1 a no-argument `git rebase` of an unpushed lane is allowed', r.status === 0, r.out);
commit('lane2.txt');
write(path.join(other, 'o2.txt'), 'o2\n'); gitOk(other, ['add', 'o2.txt']); gitOk(other, ['-c', 'core.hooksPath=' + path.join(base, 'none'), 'commit', '-q', '-m', 'o2', '--', 'o2.txt']); gitOk(other, ['push', '-q', 'origin', 'main']);
r = git(d, ['pull', '--rebase']);
R.note(`git pull --rebase on an unpushed lane: exit ${r.status} :: ${first(r)}`);
R.t('P5.2 `git pull --rebase` on an unpushed lane is allowed', r.status === 0, r.out);
r = git(d, ['rebase', '-i', '--root'], { env: { GIT_SEQUENCE_EDITOR: 'true' } });
R.note(`git rebase -i --root (rewrites pushed history too): exit ${r.status} :: ${first(r)}`);
R.t('P5.3 `rebase --root` (it would rewrite pushed commits) is refused', r.status !== 0, r.out);
R.t('P5.3b FINDING CHECK: ...but by the INTERNAL ERROR path (git hands the hook "--root" as $1), not the pushed-commit rule', /INTERNAL ERROR: git rev-list --count --root/.test(r.out), r.out);
{ // the same on a branch with NO pushed commit at all: a fresh repo, nothing pushed
  // inside the scratch Code/, so the hooks find ../_evryn-meta (a first try outside Code/ hit the
  // drafted pre-commit's loud "CANNOT FIND THE CONTROL-CHARACTER SCANNER", as designed)
  const fresh = path.join(base, 'Code', 'fresh'); gitOk(base, ['init', '-q', '-b', 'topic', fresh]);
  gitOk(fresh, ['config', 'core.hooksPath', path.join(base, 'Code', '_evryn-meta', '.githooks')]);
  for (const f of ['a', 'b']) { write(path.join(fresh, f), f + '\n'); gitOk(fresh, ['add', f]); gitOk(fresh, ['commit', '-q', '-m', f, '--', f]); }
  const rr = git(fresh, ['rebase', '-i', '--root'], { env: { GIT_SEQUENCE_EDITOR: 'true' } });
  R.note(`rebase -i --root on a never-pushed branch: exit ${rr.status} :: ${first(rr)}`);
  R.t('P5.3c FINDING CHECK: a never-pushed branch\'s `rebase --root` is also refused (a false refusal; the ruled scope allows it)', rr.status !== 0, rr.out);
}
r = git(d, ['rebase', '--onto', 'origin/main', 'HEAD~1']);
R.note(`git rebase --onto origin/main HEAD~1 (one unpushed commit): exit ${r.status} :: ${first(r)}`);
gitOk(d, ['checkout', '-q', 'main']);
r = git(d, ['rebase', 'origin/main', 'main']);
R.note(`git rebase origin/main main (explicit branch arg, from main): exit ${r.status} :: ${first(r)}`);
R.t('P5.4 `git rebase origin/main main` is refused (branch is main)', r.status !== 0, r.out);
gitOk(d, ['checkout', '-q', 'lane']);
r = git(d, ['rebase', 'origin/main', 'main']);
R.note(`git rebase origin/main main while ON lane (the branch arg names main): exit ${r.status} :: ${first(r)}`);
R.t('P5.5 ...and from another branch too', r.status !== 0, r.out);
git(d, ['rebase', '--abort']);
gitOk(d, ['checkout', '-q', 'main']);

// ---- ledger paths with spaces and non-ASCII; a rename ----
const t = dirs['evryn-team-workspace'];
const weird = 'shared/projects/helm/2026/justin-time/day one café.md';
write(path.join(t, weird), `# JT\n- a\n- b\n${CANARY}\n`);
gitOk(t, ['add', weird]); r = git(t, ['commit', '-m', 'new ledger', '--', weird]);
R.t('P5.6 a new ledger whose name has a space and "é" commits', r.status === 0, r.out);
R.note(`check-attr: ${gitOk(t, ['check-attr', 'merge', '--', weird])}`);
write(path.join(t, weird), `# JT rebuilt\n${CANARY}\n`);
r = git(t, ['commit', '-m', 'wipe', '--', weird]);
R.t('P5.7 rewriting it is refused (the hook sees the non-ASCII path)', r.status !== 0 && /may only grow/.test(r.out), r.out);
gitOk(t, ['checkout', '--', weird]);
appendAboveCanary(path.join(t, weird), '- c');
r = git(t, ['commit', '-m', 'append', '--', weird]);
R.t('P5.8 appending to it passes', r.status === 0, r.out);
const moved = 'shared/projects/helm/2026/justin-time/day-one.md';
gitOk(t, ['mv', weird, moved]);
r = git(t, ['commit', '-m', 'rename', '--', weird, moved]);
R.t('P5.9 a pure rename (R100) of a ledger passes', r.status === 0, r.out);
const away = 'shared/archive/day-one.md';
fs.mkdirSync(path.join(t, 'shared', 'archive'), { recursive: true });
gitOk(t, ['mv', moved, away]);
r = git(t, ['commit', '-m', 'archive', '--', moved, away]);
R.note(`moving a ledger OUT of the ledger patterns (to ${away}): exit ${r.status} :: ${first(r)}`);
R.t('P5.10 RECORDED: moving a ledger out of the patterns passes (it is a rename; afterwards the file is no longer a ledger)', r.status === 0, r.out);
write(path.join(t, away), `# gone\n${CANARY}\n`);
r = git(t, ['commit', '-m', 'wipe archived', '--', away]);
R.t('P5.11 RECORDED: ...and the moved file can then be wiped with no trailer (two commits, no --no-verify)', r.status === 0, r.out);

// ---- a ledger STORED CRLF (autocrlf=true on this machine, so the working tree is CRLF too) ----
const crlf = 'shared/projects/helm/2026/justin-time/crlf.md';
gitOk(t, ['config', 'core.autocrlf', 'false']);
fs.writeFileSync(path.join(t, crlf), `# CR\r\n- a\r\n- b\r\n- c\r\n${CANARY}\r\n`);
gitOk(t, ['add', crlf]); gitOk(t, ['commit', '-q', '-m', 'crlf ledger', '--', crlf]);
R.note(`stored eol: ${gitOk(t, ['ls-files', '--eol', crlf])}`);
let txt = fs.readFileSync(path.join(t, crlf), 'utf8');
fs.writeFileSync(path.join(t, crlf), txt.replace(`${CANARY}\r\n`, `- d\r\n${CANARY}\r\n`).replace('- a\r\n', '- a fixed\r\n'));
r = git(t, ['commit', '-m', 'crlf append+fix', '--', crlf]);
R.t('P5.12 a CRLF-stored ledger: one correction + an append passes', r.status === 0, r.out);
txt = fs.readFileSync(path.join(t, crlf), 'utf8');
fs.writeFileSync(path.join(t, crlf), txt.replace(/\r\n/g, '\n'));
r = git(t, ['commit', '-m', 'eol only', '--', crlf]);
R.t('P5.13 converting a CRLF-stored ledger to LF (no content change) passes (endings are not content)', r.status === 0, r.out);
gitOk(t, ['config', 'core.autocrlf', 'true']);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
