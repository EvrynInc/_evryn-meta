#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// QCA2's probe of the drafted hooks, beyond the builder's suite. Runs ONLY in a scratch Code/ built by the
// builder's own fixture (fixture-code.mjs: five clones, the drafts in a scratch _evryn-meta/.githooks).
//   SYNC_SCRATCH=<scratch> node qca2-hooks-probe.mjs <path to the subject's scripts/sync/test>
// Sections: A the Admiral's two required (c) tests, run here; B breaking the (c) rule's shape;
// C sibling commit APIs (revert, cherry-pick, interactive rebase) and the fail-safe direction;
// D the N6 cherry-pick exemption under a staged sweep. Each line is PASS when the hooks behave as
// the line says; a FAIL is a finding or a surprise, recorded, never hidden.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const T = path.resolve(process.argv[2]);
const { mkScratch, git, gitOk, write, recorder, appendAboveCanary, CANARY } = await import(pathToFileURL(path.join(T, 'helpers.mjs')).href);
const { buildCode, TEAM_LEDGER: L, TEST_LEDGER: TL, ARCHIVE_DIR: AD } = await import(pathToFileURL(path.join(T, 'fixture-code.mjs')).href);

const R = recorder('qca2-hooks-probe.mjs: the drafted hooks, shapes the builder\'s suite does not reach');
const base = mkScratch('qca2hooks');
const { code, dirs } = buildCode(base);
const d = dirs['evryn-backend'];
const TR = `Ledger-Rewrite: ${L} (standup-protocol)`;
const P = (...xs) => path.join(d, ...xs);
const show = (spec) => git(d, ['show', spec]).stdout;
const refused = (r, re) => r.status !== 0 && (!re || re.test(r.out));
const first = (r) => r.out.trim().split('\n').filter((l) => /REFUSED|BLOCKED|allowed|CANNOT|CRASHED|fatal|error|hint: /i.test(l)).slice(0, 2).join(' / ') || r.out.trim().split('\n')[0] || '(no output)';
let n = 0;
// Each rebuild is random text, so it can never pass as <=3 resembling "corrections" of the previous rebuild.
// (Run 2's rebuilds differed by one digit and DID pass that way: a probe defect, kept as the record, and a B2 limit.)
const rnd = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
const REBUILT = () => `# Standup rebuild ${++n} ${rnd()}\n\n- summary ${rnd()} ${rnd()}\n\n${CANARY}\n`;
function clean() { // put the scratch clone back on a clean main between cases (scratch only)
  git(d, ['merge', '--abort']); git(d, ['cherry-pick', '--abort']); git(d, ['revert', '--abort']); git(d, ['rebase', '--abort']);
  git(d, ['checkout', '-q', '-f', 'main']); git(d, ['clean', '-fdq']);
  const st = gitOk(d, ['status', '--porcelain']);
  if (st) throw new Error(`scratch clone not clean: ${st}`);
}
function appendCommit(text) { appendAboveCanary(P(L), text); return gitOk(d, ['commit', '-q', '-m', text, '--', L]); }

// ---------------- A. the Admiral's two required tests, run by QCA2 ----------------
appendCommit('- entry A0'); appendCommit('- entry A1'); // so HEAD~1's copy differs from HEAD's
{
  write(P(AD, 'older.md'), show(`HEAD~1:${L}`)); gitOk(d, ['add', path.join(AD, 'older.md')]);
  write(P(L), REBUILT());
  const r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'older.md')]);
  R.t('A1 (Admiral 1) an archive equal to an OLDER version, with the trailer, is refused', refused(r, /no archive copy of what it replaces/), first(r));
  R.note(`A1 output: ${first(r)}`);
  clean();
}
for (const [label, rel] of [
  ['beside current-state.md', 'shared/current-state/old-copy.md'],
  ['in a sibling folder whose name starts "archive"', 'shared/current-state/archive-old/x.md'],
  ['in a top-level archive/ folder', 'archive/x.md'],
]) {
  write(P(rel), show(`HEAD:${L}`)); gitOk(d, ['add', rel]);
  write(P(L), REBUILT());
  const r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, rel]);
  R.t(`A2 (Admiral 2) a byte-equal copy ${label} (${rel}), with the trailer, is refused`, refused(r, /no archive copy/), first(r));
  clean();
}

// ---------------- B. the rule's shape ----------------
{ // B1 an archive of a DIFFERENT file
  write(P(AD, 'tl.md'), show(`HEAD:${TL}`)); gitOk(d, ['add', path.join(AD, 'tl.md')]);
  write(P(L), REBUILT());
  const r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'tl.md')]);
  R.t('B1 an archive byte-equal to a DIFFERENT file (test-ledger.md\'s HEAD copy) is refused', refused(r, /no archive copy/), first(r));
  clean();
}
{ // B2 an archive matching HEAD's version on ANOTHER branch
  gitOk(d, ['checkout', '-q', '-b', 'other']); appendCommit('- only on the other branch');
  const otherCopy = show(`other:${L}`);
  gitOk(d, ['checkout', '-q', 'main']);
  write(P(AD, 'other.md'), otherCopy); gitOk(d, ['add', path.join(AD, 'other.md')]);
  write(P(L), REBUILT());
  const r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'other.md')]);
  R.t('B2 an archive equal to current-state.md at the tip of ANOTHER branch (not this HEAD) is refused', refused(r, /no archive copy/), first(r));
  clean();
}
{ // B3 a rename INTO archive/, then the rebuild written in its place
  fs.mkdirSync(P(AD), { recursive: true }); // git mv needs the target folder (first run crashed here; kept as the record in the log)
  gitOk(d, ['mv', L, path.join(AD, 'renamed.md')]);
  write(P(L), REBUILT()); gitOk(d, ['add', L]);
  let r = git(d, ['commit', '-m', 'rebuild', '--', L, path.join(AD, 'renamed.md')]);
  R.t('B3 git mv current-state.md into archive/ + a rebuild in its place, WITHOUT the trailer, is refused', refused(r, /may only grow/), first(r));
  r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'renamed.md')]);
  R.t('B3 ...and WITH the trailer it passes (the renamed file IS a byte-equal archive of HEAD\'s copy: honest)', r.status === 0, first(r));
  clean();
}
{ // B4 the archive added in an earlier commit, then deleted, before the rewrite
  write(P(AD, 'early.md'), show(`HEAD:${L}`)); gitOk(d, ['add', path.join(AD, 'early.md')]); gitOk(d, ['commit', '-q', '-m', 'archive', '--', path.join(AD, 'early.md')]);
  gitOk(d, ['rm', '-q', path.join(AD, 'early.md')]); gitOk(d, ['commit', '-q', '-m', 'drop archive', '--', path.join(AD, 'early.md')]);
  write(P(L), REBUILT());
  let r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L]);
  R.t('B4 an archive committed earlier and then DELETED in a later commit: the rewrite is refused', refused(r, /no archive copy/), first(r));
  clean();
  write(P(AD, 'early2.md'), show(`HEAD:${L}`)); gitOk(d, ['add', path.join(AD, 'early2.md')]); gitOk(d, ['commit', '-q', '-m', 'archive', '--', path.join(AD, 'early2.md')]);
  gitOk(d, ['rm', '-q', path.join(AD, 'early2.md')]);
  write(P(L), REBUILT());
  r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'early2.md')]);
  R.t('B4b an archive committed earlier and deleted IN the rewrite commit: refused', refused(r, /no archive copy/), first(r));
  clean();
  write(P(L), REBUILT());
  r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L]);
  R.t('B4c control: an archive committed earlier and KEPT (early2.md still in HEAD\'s tree) passes', r.status === 0, first(r));
  clean();
}
{ // B5 line endings
  const crlf = (t) => t.replace(/\r?\n/g, '\r\n');
  // (i) archive bytes CRLF, clone autocrlf=true (as on this machine): git add stores LF, so it matches
  write(P(AD, 'crlf1.md'), crlf(show(`HEAD:${L}`))); gitOk(d, ['add', path.join(AD, 'crlf1.md')]);
  write(P(L), REBUILT());
  let r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'crlf1.md')]);
  R.t('B5(i) archive written with CRLF bytes, core.autocrlf=true: stored LF, equals HEAD\'s blob, passes', r.status === 0, first(r));
  clean();
  // (ii) the same with core.autocrlf=false: the archive blob keeps CRLF, so it is not byte-equal
  gitOk(d, ['config', 'core.autocrlf', 'false']);
  write(P(AD, 'crlf2.md'), crlf(show(`HEAD:${L}`))); gitOk(d, ['add', path.join(AD, 'crlf2.md')]);
  write(P(L), REBUILT());
  r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'crlf2.md')]);
  R.t('B5(ii) archive written with CRLF bytes, core.autocrlf=false: refused (repository bytes differ; fails closed)', refused(r, /no archive copy/), first(r));
  clean();
  // (iii) current-state.md STORED CRLF (committed with autocrlf=false), then archived by a plain file copy in a
  // clone with autocrlf=true: git add normalises the NEW file to LF, so the archive never equals HEAD's CRLF blob
  write(P(L), crlf(fs.readFileSync(P(L), 'utf8')));
  r = git(d, ['commit', '-m', 'store CRLF', '--', L]);
  R.note(`B5(iii) setup: converting current-state.md to CRLF in the repository: exit ${r.status} (${first(r)}); ls-files --eol: ${gitOk(d, ['ls-files', '--eol', '--', L]).split(/\s+/).slice(0, 2).join(' ')}`);
  gitOk(d, ['config', 'core.autocrlf', 'true']);
  fs.mkdirSync(P(AD), { recursive: true });
  fs.copyFileSync(P(L), P(AD, 'copy3.md')); gitOk(d, ['add', path.join(AD, 'copy3.md')]);
  const same = gitOk(d, ['rev-parse', `:${path.posix.join(AD, 'copy3.md')}`]) === gitOk(d, ['rev-parse', `HEAD:${L}`]);
  write(P(L), REBUILT());
  r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, path.join(AD, 'copy3.md')]);
  R.note(`B5(iii) archive blob equals HEAD's blob after git add: ${same}; standup commit exit ${r.status}: ${first(r)}`);
  R.t('B5(iii) a CRLF-STORED current-state.md archived by plain copy (autocrlf=true) cannot pass: an honest standup is refused [finding if this is PASS]', refused(r, /no archive copy/), first(r));
  clean();
  // put current-state.md back to LF storage for the rest
  gitOk(d, ['config', 'core.autocrlf', 'false']);
  write(P(L), fs.readFileSync(P(L), 'utf8').replace(/\r\n/g, '\n')); git(d, ['commit', '-q', '-m', 'back to LF', '--', L]);
  gitOk(d, ['config', 'core.autocrlf', 'true']);
  clean();
}
{ // B6 the archive is STAGED but not in the commit's pathspec
  write(P(AD, 'staged.md'), show(`HEAD:${L}`)); gitOk(d, ['add', path.join(AD, 'staged.md')]);
  write(P(L), REBUILT());
  const r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L]);
  R.t('B6 an archive staged but left out of the commit (by-path commit of current-state.md only) is refused: the rule reads the COMMIT\'s tree', refused(r, /no archive copy/), first(r));
  git(d, ['reset', '-q', '--', path.join(AD, 'staged.md')]);
  clean();
}
{ // B7 a sanctioned rebuild riding with an unsanctioned rewrite of another ledger
  write(P(AD, 'b7.md'), show(`HEAD:${L}`)); gitOk(d, ['add', path.join(AD, 'b7.md')]);
  write(P(L), REBUILT()); write(P(TL), `# wiped\n${CANARY}\n`);
  const r = git(d, ['commit', '-m', 'rebuild', '-m', TR, '--', L, TL, path.join(AD, 'b7.md')]);
  R.t('B7 a valid current-state rebuild in the same commit as a wipe of test-ledger.md: refused, naming test-ledger.md', refused(r, /test-ledger\.md/), first(r));
  clean();
}

// ---------------- C. sibling commit APIs and the fail-safe direction ----------------
{ // C1 a clean `git revert` of a commit that appended to a ledger: the sequencer runs no commit-msg
  const h = appendCommit('- an entry someone later reverts');
  const before = fs.readFileSync(P(L), 'utf8');
  const r = git(d, ['revert', '--no-edit', 'HEAD']);
  const after = show(`HEAD:${L}`);
  R.note(`C1 git revert --no-edit HEAD (the append ${h.slice(0, 8)}): exit ${r.status}; the entry is ${after.includes('someone later reverts') ? 'still there' : 'GONE from HEAD'}`);
  R.t('C1 a clean revert that REMOVES a ledger entry goes through no ledger check (a sibling of N9) [finding if PASS]', r.status === 0 && !after.includes('someone later reverts') && before.includes('someone later reverts'), first(r));
  clean();
}
{ // C2 a clean cherry-pick of a commit that rewrote a ledger whole on another branch
  gitOk(d, ['checkout', '-q', '-b', 'wiper']);
  write(P(TL), `# test ledger, wiped\n${CANARY}\n`);
  const w = git(d, ['commit', '--no-verify', '-q', '-m', 'wipe (made with --no-verify on a lane)', '--', TL]);
  const sha = gitOk(d, ['rev-parse', 'HEAD']);
  gitOk(d, ['checkout', '-q', 'main']);
  const r = git(d, ['cherry-pick', sha]);
  R.note(`C2 setup exit ${w.status}; git cherry-pick of the wipe onto main: exit ${r.status}`);
  R.t('C2 a clean cherry-pick of a whole-file ledger rewrite onto main goes through no ledger check [finding if PASS]', r.status === 0 && show(`HEAD:${TL}`).includes('wiped'), first(r));
  clean();
}
function lane(name, nv = []) { // an UNPUSHED lane with two commits off main
  gitOk(d, ['checkout', '-q', '-b', name]);
  write(P(`${name}.txt`), 'one\n'); gitOk(d, ['add', `${name}.txt`]); gitOk(d, ['commit', '-q', ...nv, '-m', `${name} 1`, '--', `${name}.txt`]);
  write(P(`${name}.txt`), 'two\n'); gitOk(d, ['commit', '-q', ...nv, '-m', `${name} 2`, '--', `${name}.txt`]);
}
for (const [label, seq, extraEnv] of [
  ['fixup', "sed -i -e '2s/^pick/fixup/'", {}],
  ['squash', "sed -i -e '2s/^pick/squash/'", { GIT_EDITOR: 'true' }],
  ['reword', "sed -i -e '1s/^pick/reword/'", { GIT_EDITOR: 'true' }],
]) { // C3 interactive rebase of an UNPUSHED lane (ac.md: rebasing unpushed work is fine)
  lane(`rb-${label}`);
  const r = git(d, ['rebase', '-i', 'HEAD~2'], { env: { GIT_SEQUENCE_EDITOR: seq, ...extraEnv } });
  const stopped = fs.existsSync(P('.git', 'rebase-merge'));
  R.note(`C3 rebase -i (${label}) of an unpushed lane: exit ${r.status}; rebase left in progress: ${stopped}; ${first(r)}`);
  R.t(`C3 rebase -i with a ${label} step on an UNPUSHED lane completes (prepare-commit-msg must not read it as an amend)`, r.status === 0 && !stopped, r.out.trim().split('\n').slice(-4).join(' / '));
  clean();
}
{ // C4 a conflicted revert, concluded the way git says (`git revert --continue`)
  write(P('k.txt'), 'one\n'); gitOk(d, ['add', 'k.txt']); gitOk(d, ['commit', '-q', '-m', 'k1', '--', 'k.txt']);
  write(P('k.txt'), 'two\n'); gitOk(d, ['commit', '-q', '-m', 'k2', '--', 'k.txt']);
  write(P('k.txt'), 'three\n'); gitOk(d, ['commit', '-q', '-m', 'k3', '--', 'k.txt']);
  git(d, ['revert', '--no-edit', 'HEAD~1']); // conflicts: k2's change is overlaid by k3
  write(P('k.txt'), 'resolved\n'); gitOk(d, ['add', 'k.txt']);
  let r = git(d, ['revert', '--continue'], { env: { GIT_EDITOR: 'true' } });
  R.note(`C4 git revert --continue after a resolved conflict: exit ${r.status}; REVERT_HEAD left: ${fs.existsSync(P('.git', 'REVERT_HEAD'))}; ${first(r)}`);
  const refusedCont = r.status !== 0;
  r = git(d, ['commit', '-m', 'revert k2, resolved', '--', 'k.txt']);
  R.note(`C4 ...then by path: exit ${r.status}; REVERT_HEAD left: ${fs.existsSync(P('.git', 'REVERT_HEAD'))}`);
  R.t('C4 `git revert --continue` is refused (REVERT_HEAD is not exempt) and the by-path commit the message names concludes it', refusedCont && r.status === 0 && !fs.existsSync(P('.git', 'REVERT_HEAD')), first(r));
  clean();
}
{ // C5 the fail-safe: ALL of scripts/sync/hooks/ gone, and NO --no-verify anywhere
  const hooksDir = path.join(code, '_evryn-meta', 'scripts', 'sync', 'hooks');
  fs.renameSync(hooksDir, `${hooksDir}.away`);
  try {
    gitOk(d, ['checkout', '-q', '-b', 'c5side']); write(P('s5.txt'), 's\n'); gitOk(d, ['add', 's5.txt']); gitOk(d, ['commit', '-q', '--no-verify', '-m', 's5', '--', 's5.txt']);
    const pick = gitOk(d, ['rev-parse', 'HEAD']);
    gitOk(d, ['checkout', '-q', 'main']); write(P('m5.txt'), 'm\n'); gitOk(d, ['add', 'm5.txt']); gitOk(d, ['commit', '-q', '--no-verify', '-m', 'm5', '--', 'm5.txt']);
    let r = git(d, ['merge', '--no-edit', 'c5side']);
    const mid = fs.existsSync(P('.git', 'MERGE_HEAD'));
    R.note(`C5 plain git merge (no --no-verify): exit ${r.status}; MERGE_HEAD left: ${mid}; ${first(r)}`);
    R.t('C5 with scripts/sync/hooks gone, a plain git merge is refused LOUDLY by commit-msg (skippable) and git says how to finish', r.status !== 0 && /CANNOT FIND THE SYNC LEDGER CHECK/.test(r.out), first(r));
    R.t('C5 ...and that refusal LEAVES THE FOLDER MID-MERGE (MERGE_HEAD) [the state a seat\'s `git pull --no-rebase` would be left in]', mid, `MERGE_HEAD=${mid}`);
    git(d, ['merge', '--abort']);
    r = git(d, ['cherry-pick', pick]);
    R.t('C5 a clean cherry-pick goes through (prepare-commit-msg is inline; nothing else runs)', r.status === 0 && !fs.existsSync(P('.git', 'CHERRY_PICK_HEAD')), first(r));
    r = git(d, ['revert', '--no-edit', 'HEAD']);
    R.t('C5 a clean revert goes through', r.status === 0, first(r));
    lane('c5lane', ['--no-verify']); // run 2 crashed here: the lane's own commits need --no-verify with the hooks gone
    r = git(d, ['rebase', '-i', 'HEAD~2'], { env: { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/fixup/'" } });
    R.note(`C5 rebase -i fixup with pre-rebase.sh gone (no --no-verify): exit ${r.status}; ${first(r)}`);
    r = git(d, ['rebase', '--no-verify', '-i', 'HEAD~2'], { env: { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/fixup/'" } });
    R.t('C5 ...with --no-verify the rebase steps run, and the inline prepare-commit-msg alone does not stop them', r.status === 0 && !fs.existsSync(P('.git', 'rebase-merge')), r.out.trim().split('\n').slice(-3).join(' / '));
    clean();
  } finally { fs.renameSync(`${hooksDir}.away`, hooksDir); }
}
{ // C6 node missing from PATH (a git client that runs hooks with a trimmed PATH)
  const nodeDir = path.dirname(process.execPath).toLowerCase().replace(/\\/g, '/');
  const sep = process.platform === 'win32' ? ';' : ':';
  const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const trimmed = process.env[pathKey].split(sep).filter((p) => p.toLowerCase().replace(/\\/g, '/').replace(/\/$/, '') !== nodeDir.replace(/\/$/, '')).join(sep);
  write(P('n6.txt'), 'x\n'); gitOk(d, ['add', 'n6.txt']);
  const r = git(d, ['commit', '-m', 'no node', '--', 'n6.txt'], { env: { [pathKey]: trimmed } });
  R.note(`C6 commit by path with node off PATH: exit ${r.status}; output: ${r.out.trim().split('\n').slice(0, 3).join(' / ')}`);
  R.t('C6 with node off PATH the refusal names the real cause (not "stray control character") [finding if FAIL]', r.status !== 0 && !/stray control character/.test(r.out), r.out.trim().split('\n').slice(0, 3).join(' / '));
  git(d, ['reset', '-q', '--', 'n6.txt']);
  clean();
}

// ---------------- D. N6: can a staged sweep ride a cherry-pick conclusion? ----------------
{
  gitOk(d, ['checkout', '-q', '-b', 'pick-src']);
  write(P('a6.txt'), 'a from the picked commit\n'); write(P('k6.txt'), 'k side\n');
  gitOk(d, ['add', 'a6.txt', 'k6.txt']); gitOk(d, ['commit', '-q', '-m', 'pick me', '--', 'a6.txt', 'k6.txt']);
  const pick = gitOk(d, ['rev-parse', 'HEAD']);
  gitOk(d, ['checkout', '-q', 'main']); write(P('k6.txt'), 'k main\n'); gitOk(d, ['add', 'k6.txt']); gitOk(d, ['commit', '-q', '-m', 'k main', '--', 'k6.txt']);
  // D0: anything staged BEFORE the pick: git itself refuses to start
  write(P('pre.txt'), 'staged first\n'); gitOk(d, ['add', 'pre.txt']);
  let r = git(d, ['cherry-pick', pick]);
  R.t('D0 a cherry-pick with an unrelated file already staged: git itself refuses to start (so no sweep from before the pick)', r.status !== 0 && !fs.existsSync(P('.git', 'CHERRY_PICK_HEAD')), first(r));
  git(d, ['reset', '-q', '--', 'pre.txt']); fs.rmSync(P('pre.txt'));
  // D1: during the stop, ANOTHER SEAT stages its own edit to a file the picked commit also touches
  r = git(d, ['cherry-pick', pick]);
  R.note(`D1 cherry-pick stops: exit ${r.status}; CHERRY_PICK_HEAD ${fs.existsSync(P('.git', 'CHERRY_PICK_HEAD'))}`);
  write(P('a6.txt'), 'ANOTHER SEAT\'s edit, staged while the pick was stopped\n'); gitOk(d, ['add', 'a6.txt']);
  write(P('k6.txt'), 'k resolved\n'); gitOk(d, ['add', 'k6.txt']);
  r = git(d, ['commit', '--no-edit']);
  const landed = show('HEAD:a6.txt');
  R.note(`D1 bare conclusion: exit ${r.status}; HEAD:a6.txt = ${JSON.stringify(landed.trim())}`);
  R.t('D1 the narrowed exemption still lets another seat\'s staged edit to a PICKED file ride the conclusion (residual, by name only) [finding if PASS]', r.status === 0 && /ANOTHER SEAT/.test(landed), first(r));
  clean();
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
