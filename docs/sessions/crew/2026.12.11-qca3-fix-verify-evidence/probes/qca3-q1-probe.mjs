#!/usr/bin/env node
// QCA3's Q1 probe: the drafted prepare-commit-msg's rebase-state pass, on shapes the builder's
// suite and DCA3's probe do not reach. Scratch repos only; the draft is the only hook.
//   SYNC_SCRATCH=<scratch> node qca3-q1-probe.mjs <path to prepare-commit-msg.draft>
// Rows marked [consequence] record a permissive behaviour the fix is expected to have; rows
// marked [finding if FAIL] are the ones a regression would turn red.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const DRAFT = process.argv[2];
if (!DRAFT || !fs.existsSync(DRAFT)) { console.error('usage: qca3-q1-probe.mjs <prepare-commit-msg.draft>'); process.exit(2); }
const S = process.env.SYNC_SCRATCH;
if (!S) { console.error('REFUSED: set SYNC_SCRATCH'); process.exit(2); }
if (spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: S }).status === 0) { console.error('REFUSED: SYNC_SCRATCH is inside a repo'); process.exit(2); }
const base = fs.mkdtempSync(path.join(S, 'q1-'));
const ID = ['-c', 'user.name=t', '-c', 'user.email=t@t'];
const git = (cwd, args, env = {}) => { const r = spawnSync('git', [...ID, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } }); return { status: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const ok = (cwd, args, env) => { const r = git(cwd, args, env); if (r.status !== 0) throw new Error(`git ${args.join(' ')} in ${cwd}: ${r.out}`); return r.out.trim(); };
let pass = 0, fail = 0;
const t = (name, cond, detail) => { if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name}${detail ? `\n     detail: ${String(detail).trim().split('\n').slice(0, 6).join(' / ')}` : ''}`); } };
const note = (s) => console.log(`     ${s}`);
const REWORD = { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/reword/'", GIT_EDITOR: "sed -i -e '1s/$/ (reworded)/'" };
const EDIT = { GIT_SEQUENCE_EDITOR: "sed -i -e '1s/^pick/edit/'" };
let n = 0;
const commit = (d, msg, file = 'f.txt') => { fs.writeFileSync(path.join(d, file), `${msg} ${++n}\n`); ok(d, ['add', file]); ok(d, ['commit', '-q', '-m', msg, '--', file]); };
const inRebase = (gd) => fs.existsSync(path.join(gd, 'rebase-merge')) || fs.existsSync(path.join(gd, 'rebase-apply'));
const refused = (r) => r.status !== 0 && /Make a new commit/.test(r.out);

function repo(name, hook = DRAFT) {
  const hooks = path.join(base, `${name}-hooks`);
  fs.mkdirSync(hooks, { recursive: true });
  fs.copyFileSync(hook, path.join(hooks, 'prepare-commit-msg'));
  const d = path.join(base, name);
  ok(base, ['init', '-q', '-b', 'main', name]);
  ok(d, ['config', 'core.autocrlf', 'false']);
  ok(d, ['config', 'core.hooksPath', hooks.replace(/\\/g, '/')]);
  commit(d, 'one'); commit(d, 'two');
  return d;
}
console.log(`# qca3-q1-probe  ${new Date().toISOString()}  ${ok(base, ['--version'])}  draft: ${DRAFT}`);

// P1 (information): what GIT_DIR, if any, does git hand this hook? Decides which branch of the
// draft's folder-finding actually runs (GIT_DIR, a .git folder, or a gitdir: file).
{
  const dbg = path.join(base, 'dbg-hook');
  const log = path.join(base, 'dbg.log').replace(/\\/g, '/');
  fs.writeFileSync(dbg, `#!/bin/sh\necho "args=[$*] GIT_DIR=[\${GIT_DIR-<unset>}] pwd=[$(pwd)] dotgit=[$( [ -f .git ] && echo file || ([ -d .git ] && echo dir || echo none))]" >> "${log}"\nexit 0\n`);
  const d = repo('p1', dbg);
  fs.appendFileSync(log, 'main checkout, plain amend:\n'); git(d, ['commit', '-q', '--amend', '--no-edit']);
  fs.appendFileSync(log, 'main checkout, rebase -i reword:\n'); git(d, ['rebase', '-q', '-i', 'HEAD~1'], { GIT_SEQUENCE_EDITOR: "sed -i -e '1s/^pick/reword/'", GIT_EDITOR: 'true' });
  const wt = path.join(base, 'p1-wt'); ok(d, ['worktree', 'add', '-q', '-b', 'w1', wt]);
  fs.appendFileSync(log, 'linked worktree, plain amend:\n'); git(wt, ['commit', '-q', '--amend', '--no-edit']);
  fs.appendFileSync(log, 'linked worktree, rebase -i reword:\n'); git(wt, ['rebase', '-q', '-i', 'HEAD~1'], { GIT_SEQUENCE_EDITOR: "sed -i -e '1s/^pick/reword/'", GIT_EDITOR: 'true' });
  for (const l of fs.readFileSync(log, 'utf8').trim().split('\n')) note(`P1 ${l}`);
}

// P2: a linked worktree whose .git file ends in CRLF (git writes LF; a tool could rewrite it).
{
  const d = repo('p2');
  const wt = path.join(base, 'p2-wt'); ok(d, ['worktree', 'add', '-q', '-b', 'w2', wt]);
  commit(wt, 'w one'); commit(wt, 'w two');
  const gf = path.join(wt, '.git');
  const raw = fs.readFileSync(gf, 'utf8');
  note(`P2 the .git file as git wrote it: ${JSON.stringify(raw)}`);
  fs.unlinkSync(gf); // git marks a worktree's .git file hidden on Windows; overwriting it in place is EPERM
  fs.writeFileSync(gf, raw.replace(/\r?\n/g, '\r\n'));
  const st = git(wt, ['status', '--porcelain']);
  note(`P2 git still reads the CRLF .git file: status exit ${st.status}`);
  const r = git(wt, ['rebase', '-i', 'HEAD~2'], REWORD);
  const gd = ok(wt, ['rev-parse', '--path-format=absolute', '--git-dir']);
  note(`P2 reword in that worktree: exit ${r.status}; rebase left in progress: ${inRebase(gd)}; ${r.out.trim().split('\n').slice(-1)[0]}`);
  t('P2 a reword in a linked worktree whose .git file ends in CRLF completes [finding if FAIL: the hook keeps a \\r]', r.status === 0 && !inRebase(gd), r.out);
  if (inRebase(gd)) git(wt, ['rebase', '--abort']);
  // The same CRLF .git file, but with GIT_DIR forced unset for the hook, so the draft's own
  // gitdir:-file branch is what runs (git exports GIT_DIR to a linked worktree's hooks, P1).
  const hooksDir = ok(wt, ['config', '--get', 'core.hooksPath']);
  const wrapDir = path.join(base, 'p2-wrap'); fs.mkdirSync(wrapDir, { recursive: true });
  fs.writeFileSync(path.join(wrapDir, 'prepare-commit-msg'), `#!/bin/sh\nunset GIT_DIR\nexec sh "${hooksDir}/prepare-commit-msg" "$@"\n`);
  commit(wt, 'w three');
  const r2 = git(wt, ['-c', `core.hooksPath=${wrapDir.replace(/\\/g, '/')}`, 'rebase', '-i', 'HEAD~2'], REWORD);
  note(`P2b reword with GIT_DIR unset for the hook, CRLF .git file: exit ${r2.status}; in progress: ${inRebase(gd)}`);
  t('P2b with GIT_DIR unset, the draft\'s gitdir:-file branch on a CRLF .git file still finds the rebase [finding if FAIL: the read keeps a \\r]', r2.status === 0 && !inRebase(gd), r2.out);
  if (inRebase(gd)) git(wt, ['rebase', '--abort']);
  fs.unlinkSync(gf); fs.writeFileSync(gf, raw);
  commit(wt, 'w four');
  const r3 = git(wt, ['-c', `core.hooksPath=${wrapDir.replace(/\\/g, '/')}`, 'rebase', '-i', 'HEAD~2'], REWORD);
  t('P2c control: with GIT_DIR unset and the .git file as git wrote it (LF), the gitdir:-file branch finds the rebase', r3.status === 0 && !inRebase(gd), r3.out);
  if (inRebase(gd)) git(wt, ['rebase', '--abort']);
}

// P3: a linked worktree made with relative paths (worktree add --relative-paths, git 2.48+).
{
  const d = repo('p3');
  const wt = path.join(base, 'p3-wt');
  const add = git(d, ['worktree', 'add', '-q', '--relative-paths', '-b', 'w3', wt]);
  if (add.status !== 0) { note(`P3 --relative-paths not supported here: ${add.out.trim()}`); }
  else {
    note(`P3 the .git file: ${JSON.stringify(fs.readFileSync(path.join(wt, '.git'), 'utf8'))}`);
    commit(wt, 'w one'); commit(wt, 'w two');
    const r = git(wt, ['rebase', '-i', 'HEAD~2'], REWORD);
    const gd = ok(wt, ['rev-parse', '--path-format=absolute', '--git-dir']);
    t('P3 a reword in a worktree with a RELATIVE gitdir completes', r.status === 0 && !inRebase(gd) && ok(wt, ['log', '-1', '--format=%s']).endsWith('(reworded)'), r.out);
    if (inRebase(gd)) git(wt, ['rebase', '--abort']);
    const a = git(wt, ['commit', '--amend', '--no-edit']);
    t('P3 ...and a plain amend there is refused', refused(a), a.out);
  }
}

// P4: state is per worktree: a rebase in progress in ONE worktree must not open the amend in another.
{
  const d = repo('p4');
  const wt = path.join(base, 'p4-wt'); ok(d, ['worktree', 'add', '-q', '-b', 'w4', wt]);
  commit(wt, 'w one'); commit(wt, 'w two');
  const r = git(wt, ['rebase', '-i', 'HEAD~2'], EDIT); // stops at the edit step, rebase-merge/ present in the worktree's git dir
  const wgd = ok(wt, ['rev-parse', '--path-format=absolute', '--git-dir']);
  note(`P4 worktree stopped at an edit step: rebase exit ${r.status}; in progress: ${inRebase(wgd)}`);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('P4 a plain amend in the MAIN checkout while a LINKED worktree is mid-rebase is refused', refused(a), a.out);
  git(wt, ['rebase', '--abort']);
  const r2 = git(d, ['rebase', '-i', 'HEAD~1'], EDIT);
  note(`P4 main checkout stopped at an edit step: exit ${r2.status}; in progress: ${inRebase(path.join(d, '.git'))}`);
  const a2 = git(wt, ['commit', '--amend', '--no-edit']);
  t('P4 a plain amend in a LINKED worktree while the MAIN checkout is mid-rebase is refused', refused(a2), a2.out);
  git(d, ['rebase', '--abort']);
}

// P5 [consequence]: amend while a rebase is stopped by a CONFLICT (not an edit step) passes.
{
  const d = repo('p5');
  ok(d, ['checkout', '-q', '-b', 'lane']); fs.writeFileSync(path.join(d, 'c.txt'), 'lane\n'); ok(d, ['add', 'c.txt']); ok(d, ['commit', '-q', '-m', 'lane c', '--', 'c.txt']);
  ok(d, ['checkout', '-q', 'main']); fs.writeFileSync(path.join(d, 'c.txt'), 'main\n'); ok(d, ['add', 'c.txt']); ok(d, ['commit', '-q', '-m', 'main c', '--', 'c.txt']);
  const mainTip = ok(d, ['rev-parse', 'main']);
  ok(d, ['checkout', '-q', 'lane']);
  const r = git(d, ['rebase', 'main']);
  note(`P5 rebase stopped on a conflict: exit ${r.status}; HEAD is main's tip: ${ok(d, ['rev-parse', 'HEAD']) === mainTip}`);
  // (run 1 amended with the conflict unresolved: git itself refuses that before any hook runs)
  fs.writeFileSync(path.join(d, 'c.txt'), 'resolved\n'); ok(d, ['add', 'c.txt']);
  // --no-edit, not -m: `--amend -m` reaches this hook as "message", never "commit HEAD" (the draft's
  // own note), so an -m amend would pass by that known gap and test nothing about the rebase pass.
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('P5 [consequence] an amend while a rebase is stopped on a CONFLICT passes (not only at edit steps)', a.status === 0, a.out);
  note(`P5 ...and what it amended: main's own tip ${mainTip.slice(0, 8)}, which HEAD pointed at (main itself is unmoved: ${ok(d, ['rev-parse', 'main']) === mainTip})`);
  git(d, ['rebase', '--abort']);
}

// P6 [consequence]: `git am` stopped on its FIRST patch, on main, where HEAD is a pushed commit.
{
  const d = repo('p6');
  const remote = path.join(base, 'p6-remote.git'); ok(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  ok(d, ['remote', 'add', 'origin', remote]); ok(d, ['push', '-q', '-u', 'origin', 'main']);
  const pushed = ok(d, ['rev-parse', 'HEAD']);
  ok(d, ['checkout', '-q', '-b', 'side', 'HEAD~1']); fs.writeFileSync(path.join(d, 'f.txt'), 'a conflicting edit\n'); ok(d, ['add', 'f.txt']); ok(d, ['commit', '-q', '-m', 'side patch', '--', 'f.txt']);
  const patch = path.join(base, 'p6.patch'); fs.writeFileSync(patch, ok(d, ['format-patch', '-1', '--stdout', 'side']) + '\n');
  ok(d, ['checkout', '-q', 'main']);
  const am = git(d, ['am', patch]);
  note(`P6 git am on main stopped on its first patch: exit ${am.status}; rebase-apply present: ${fs.existsSync(path.join(d, '.git', 'rebase-apply'))}; HEAD is the pushed commit: ${ok(d, ['rev-parse', 'HEAD']) === pushed}`);
  const a = git(d, ['commit', '--amend', '--no-edit']); // --no-edit: see P5
  const m = git(d, ['commit', '--amend', '-m', 'an -m amend, for comparison']);
  note(`P6 for comparison, an --amend -m here: exit ${m.status} (the hook sees "message", the known H4-gap shape, rebase state or not)`);
  if (m.status === 0) git(d, ['reset', '-q', '--soft', 'HEAD@{1}']);
  const after = ok(d, ['rev-parse', 'main']);
  t('P6 [consequence] an amend while `git am` is stopped on its FIRST patch passes, and REWRITES main\'s pushed tip', a.status === 0 && after !== pushed, a.out);
  note(`P6 main moved ${pushed.slice(0, 8)} -> ${after.slice(0, 8)}; origin/main still ${ok(d, ['rev-parse', 'origin/main']).slice(0, 8)}; is the pushed commit an ancestor of main now: ${git(d, ['merge-base', '--is-ancestor', pushed, 'main']).status === 0}`);
  git(d, ['am', '--abort']);
  note(`P6 after git am --abort, main is ${ok(d, ['rev-parse', 'main']).slice(0, 8)} (abort restores ORIG_HEAD: ${ok(d, ['rev-parse', 'main']) === pushed})`);
}

// P7 [consequence]: a stale rebase-apply/ left behind (a crashed am) opens the amend for good.
{
  const d = repo('p7');
  fs.mkdirSync(path.join(d, '.git', 'rebase-apply'));
  const st = git(d, ['status']);
  note(`P7 git status with an empty stale rebase-apply/: ${st.out.trim().split('\n').filter((l) => /am|rebase/i.test(l)).join(' / ') || '(no mention of am or rebase)'}`);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('P7 [consequence] with a stale, empty rebase-apply/ folder, a plain amend passes', a.status === 0, a.out);
  fs.rmdirSync(path.join(d, '.git', 'rebase-apply'));
  const a2 = git(d, ['commit', '--amend', '--no-edit']);
  t('P7 control: with the stale folder removed, the same amend is refused', refused(a2), a2.out);
}

// P8: -C HEAD and -c HEAD during a stopped rebase pass on the same terms (they look like an amend).
{
  const d = repo('p8');
  ok(d, ['checkout', '-q', '-b', 'lane']); commit(d, 'l1'); commit(d, 'l2');
  git(d, ['rebase', '-i', 'HEAD~2'], EDIT);
  fs.writeFileSync(path.join(d, 'g.txt'), 'g\n'); ok(d, ['add', 'g.txt']);
  const c = git(d, ['commit', '-C', 'HEAD', '--', 'g.txt']);
  t('P8 [consequence] `git commit -C HEAD` during a stopped edit step passes too', c.status === 0, c.out);
  git(d, ['rebase', '--abort']);
}

// P9: GIT_DIR set by the caller to a relative path, a plain amend (no rebase) is still refused.
{
  const d = repo('p9');
  const a = git(d, ['commit', '--amend', '--no-edit'], { GIT_DIR: '.git' });
  t('P9 an amend with GIT_DIR=.git set by the caller and no rebase is refused', refused(a), a.out);
  fs.mkdirSync(path.join(base, 'decoy', 'rebase-merge'), { recursive: true });
  const a2 = git(d, ['commit', '--amend', '--no-edit'], { GIT_DIR: path.join(d, '.git') });
  t('P9 an amend with GIT_DIR pointing at the real (absolute) git dir and no rebase is refused', refused(a2), a2.out);
}
console.log(`# ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
