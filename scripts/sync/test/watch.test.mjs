#!/usr/bin/env node
// Tests for piece 1, the Sync Watcher (scripts/sync/watch.mjs).
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/watch.test.mjs
// Two scratch "machines" (laptop, desktop) share a bare remote. Every Phase 3 §(ii) row is driven
// with its message text asserted, plus --dry-run's no-change proof, the ledger locks held during a
// real merge against a concurrent append-entry.mjs, the singleton pidfile, and a watcher merge
// passing through the drafted hooks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, appendAboveCanary, SYNC_DIR, SCRIPTS_DIR, CANARY } from './helpers.mjs';
import { buildCode, TEAM_LEDGER } from './fixture-code.mjs';

const R = recorder('watch.test.mjs: the Sync Watcher');
const WATCH = path.join(SYNC_DIR, 'watch.mjs');
const DRIVER = path.join(SYNC_DIR, 'appendonly-driver.mjs');
const base = mkScratch('watch');
const fwd = (p) => p.replace(/\\/g, '/');
const WED = '2026-12-09T14:00:00-08:00';
let seq = 0;

function machines(label) {
  const dir = fs.mkdtempSync(path.join(base, `${label}-`));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, 'log.md'), `# Log\n\n${CANARY}\n`);
    write(path.join(d, 'f.txt'), 'f\n'); write(path.join(d, 'c.txt'), 'c\n');
    write(path.join(d, '.gitattributes'), 'log.md merge=appendonly\n');
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const onFile = path.join(dir, 'on.json');
  write(onFile, JSON.stringify({ by: 'test seat', until: '2026-12-09T18:00:00-08:00' }));
  return { dir, ...m, remote: path.join(dir, 'remote.git'), onFile, state: path.join(dir, 'state.json'), pid: path.join(dir, 'w.pid') };
}
function watch(m, repo, extra = [], opts = {}) {
  const args = [WATCH, '--once', '--repo', repo, '--on-file', m.onFile, '--test-now', opts.now || WED, '--pidfile', m.pid, '--state', m.state, ...extra];
  const r = node(args);
  const lines = r.stdout.trim().split(/\r?\n/);
  return { ...r, last: lines[lines.length - 1] || '' };
}
function commitFile(d, f, text, msg = `c${++seq}`) { write(path.join(d, f), text); gitOk(d, ['add', f]); gitOk(d, ['commit', '-q', '-m', msg, '--', f]); }
function snapshot(d) {
  const refs = gitOk(d, ['for-each-ref', '--format=%(refname) %(objectname)']);
  const status = gitOk(d, ['status', '--porcelain=v1', '--untracked-files=all']);
  const h = crypto.createHash('sha256');
  const walk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name === '.git') continue;
      const q = path.join(p, e.name);
      if (e.isDirectory()) walk(q); else { h.update(path.relative(d, q)); h.update(fs.readFileSync(q)); }
    }
  };
  walk(d);
  const gd = gitOk(d, ['rev-parse', '--path-format=absolute', '--git-dir']);
  const states = ['MERGE_HEAD', 'index.lock', 'rebase-merge'].filter((s) => fs.existsSync(path.join(gd, s))).join(',');
  return `${refs}\n--status--\n${status}\n--tree--\n${h.digest('hex')}\n--states--\n${states}`;
}
const exit3 = (r, text) => r.status === 3 && r.last.includes(text);

// ---- R1: behind, clean: fast-forward; diverged: a merge commit, union of the ledger, push ----
{
  const m = machines('r1');
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop 1'); gitOk(m.laptop, ['commit', '-q', '-m', 'l1', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  let r = watch(m, m.desktop);
  R.t('R1 strictly behind: a fast-forward (no new commit), exit 0', r.status === 0 && /merged 1 commit\(s\) \(fast-forward, 1 ledger lock/.test(r.stdout) && gitOk(m.desktop, ['rev-parse', 'HEAD']) === gitOk(m.laptop, ['rev-parse', 'HEAD']), r.out);
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop 2'); gitOk(m.laptop, ['commit', '-q', '-m', 'l2', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(m.desktop, 'log.md'), '- desktop 1'); gitOk(m.desktop, ['commit', '-q', '-m', 'd1', '--', 'log.md']);
  const dHead = gitOk(m.desktop, ['rev-parse', 'HEAD']);
  gitOk(m.desktop, ['fetch', '-q']);
  const predicted = gitOk(m.desktop, ['merge-tree', '--write-tree', 'HEAD', 'origin/main']).split('\n')[0];
  r = watch(m, m.desktop);
  const parents = gitOk(m.desktop, ['rev-list', '--parents', '-n1', 'HEAD']).split(' ');
  const log = fs.readFileSync(path.join(m.desktop, 'log.md'), 'utf8');
  R.t('R1 diverged: a merge commit with two parents, both ids kept, then pushed', r.status === 0 && parents.length === 3 && parents.includes(dHead) && /pushed 2 commit\(s\)/.test(r.stdout) && gitOk(m.remote, ['rev-parse', 'main']) === gitOk(m.desktop, ['rev-parse', 'HEAD']), r.out);
  R.t('R1 the merge commit carries no content of its own (its tree is exactly the dry run\'s predicted tree)', gitOk(m.desktop, ['rev-parse', 'HEAD^{tree}']) === predicted);
  R.t('R1 the ledger unioned: all three entries, one canary, canary last', /- laptop 1/.test(log) && /- laptop 2/.test(log) && /- desktop 1/.test(log) && log.trimEnd().endsWith(CANARY) && log.split(CANARY).length === 2, log);
  R.t('R1 no ledger lock left behind', !fs.existsSync(path.join(m.desktop, 'log.md.lock')));
  r = watch(m, m.desktop);
  R.t('R1 a cycle with nothing to do says "up to date"', r.status === 0 && /desktop: up to date/.test(r.stdout), r.out);
}

// ---- R2: an uncommitted file overlaps the incoming change: wait 4 cycles, escalate on the 5th ----
{
  const m = machines('r2');
  commitFile(m.laptop, 'f.txt', 'f from laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'f being edited on desktop\n');
  gitOk(m.desktop, ['fetch', '-q']); // fetching is the watcher's one allowed change; done first so the snapshot isolates the rest
  const before = snapshot(m.desktop);
  const outs = [];
  for (let k = 0; k < 5; k++) outs.push(watch(m, m.desktop));
  R.t('R2 cycles 1-4 wait (exit 0, "waiting ... (n/5)")', outs.slice(0, 4).every((o, k) => o.status === 0 && o.stdout.includes(`(${k + 1}/5)`)), outs.map((o) => o.last).join('\n'));
  R.t('R2 cycle 5 escalates with the table\'s words, exit 3', exit3(outs[4], '`f.txt` has been uncommitted for 10 minutes and blocks a merge from the other machine. Commit or release it.'), outs[4].out);
  const after = snapshot(m.desktop);
  const diff = before.split('\n').filter((l) => !after.split('\n').includes(l)).concat(['--after--'], after.split('\n').filter((l) => !before.split('\n').includes(l)));
  R.t('R2 the folder is exactly as found (refs, status, tree, no MERGE_HEAD)', before === after, diff.join('\n'));
}

// ---- R3: dry run predicts a conflict ----
{
  const m = machines('r3');
  commitFile(m.laptop, 'c.txt', 'laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  commitFile(m.desktop, 'c.txt', 'desktop\n');
  gitOk(m.desktop, ['fetch', '-q']);
  const before = snapshot(m.desktop);
  const r = watch(m, m.desktop);
  R.t('R3 a predicted conflict escalates with the table\'s words, exit 3', exit3(r, "Conflict predicted in `c.txt` against GitHub's `main`. I merged nothing. The owner resolves it in a separate worktree"), r.out);
  R.t('R3 the folder is exactly as found, and no ledger lock is left', snapshot(m.desktop) === before && !fs.existsSync(path.join(m.desktop, 'log.md.lock')));
  // a ledger rewrite on one machine against an append on the other is a predicted conflict too
  const m2 = machines('r3b');
  commitFile(m2.laptop, 'log.md', `# Log (rebuilt)\n- summary\n${CANARY}\n`); gitOk(m2.laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(m2.desktop, 'log.md'), '- desktop'); gitOk(m2.desktop, ['commit', '-q', '-m', 'd', '--', 'log.md']);
  const r2 = watch(m2, m2.desktop);
  R.t('R3 a ledger rewrite vs an append is a predicted conflict (the driver refuses), exit 3', exit3(r2, 'Conflict predicted in `log.md`'), r2.out);
}

// ---- R4: a merge or rebase in progress ----
{
  const m = machines('r4');
  commitFile(m.desktop, 'c.txt', 'desktop\n');
  gitOk(m.desktop, ['checkout', '-q', '-b', 'side', 'HEAD~1']); commitFile(m.desktop, 'c.txt', 'side\n'); gitOk(m.desktop, ['checkout', '-q', 'main']);
  git(m.desktop, ['merge', 'side']);
  let before = snapshot(m.desktop);
  let r = watch(m, m.desktop);
  R.t('R4 a merge in progress escalates with the table\'s words, exit 3', exit3(r, 'A merge/rebase is in progress in the shared folder. I touched nothing.'), r.out);
  R.t('R4 ...and the folder is exactly as found', snapshot(m.desktop) === before);
  git(m.desktop, ['merge', '--abort']);
  gitOk(m.desktop, ['checkout', '-q', 'side']);
  git(m.desktop, ['rebase', 'main']); // conflicts, leaving rebase-merge/
  before = snapshot(m.desktop);
  r = watch(m, m.desktop);
  R.t('R4 a rebase in progress escalates with the same words (checked before the detached-HEAD branch check)', exit3(r, 'A merge/rebase is in progress in the shared folder. I touched nothing.'), r.out);
  R.t('R4 ...and the folder is exactly as found', snapshot(m.desktop) === before);
}

// ---- R5: index.lock: stale escalates (whatever git.exe runs elsewhere), fresh is skipped; never deleted ----
{
  const m = machines('r5');
  const lock = path.join(m.desktop, '.git', 'index.lock');
  fs.writeFileSync(lock, '');
  let r = watch(m, m.desktop);
  R.t('R5 a fresh index.lock (a seat committing now) is skipped this cycle, exit 0', r.status === 0 && /busy: a git command holds index.lock/.test(r.stdout), r.out);
  const old = new Date(Date.now() - 10 * 60 * 1000); fs.utimesSync(lock, old, old);
  r = watch(m, m.desktop);
  R.t('R5 an index.lock older than 2 minutes escalates, exit 3, naming its age, the git.exe count as context, and the clear command',
    r.status === 3 && /^desktop: Stale `index.lock` \(`10m \d+s old`; (\d+|unknown) git\.exe process\(es\) running machine-wide, which may be unrelated\): every commit here is blocked\. Clear it with `rm ".*index\.lock"`/.test(r.last), r.out);
  R.t('R5 the watcher did NOT delete the lock', fs.existsSync(lock));
  fs.unlinkSync(lock);
}

// ---- R6: off main ----
{
  const m = machines('r6');
  gitOk(m.desktop, ['checkout', '-q', '-b', 'someone-elses']);
  const r = watch(m, m.desktop);
  R.t('R6 off main escalates with the table\'s words, exit 3', exit3(r, 'The shared folder is on `someone-elses`, not `main`. Someone checked out; I touched nothing.'), r.out);
}

// ---- R7: push refused 3 cycles in a row ----
{
  const m = machines('r7');
  write(path.join(m.remote, 'hooks', 'pre-receive'), '#!/bin/sh\necho "push protection: refused for the test" >&2\nexit 1\n');
  commitFile(m.desktop, 'f.txt', 'desktop work\n');
  const outs = [watch(m, m.desktop), watch(m, m.desktop), watch(m, m.desktop)];
  R.t('R7 cycles 1-2: "push refused (n/3)", exit 0', outs[0].status === 0 && /push refused \(1\/3\)/.test(outs[0].stdout) && outs[1].status === 0 && /push refused \(2\/3\)/.test(outs[1].stdout), outs.map((o) => o.last).join('\n'));
  R.t('R7 cycle 3 escalates with the table\'s words, exit 3', outs[2].status === 3 && /^desktop: `main` won't push \(`.+`\); this machine is `1` commits ahead\.$/.test(outs[2].last), outs[2].out);
}

// ---- Q5 (QCA2): "never force-pushes", guarded. The remote gains a commit AFTER the watcher's
// fetch and BEFORE its push. A plain push is refused as a non-fast-forward and the other commit
// survives; a forced push would overwrite it. ----
{
  const m = machines('q5');
  commitFile(m.laptop, 'c.txt', 'laptop 1\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  commitFile(m.laptop, 'c.txt', 'laptop 2, the raced commit\n'); // made now, pushed by the hook below
  const raced = gitOk(m.laptop, ['rev-parse', 'HEAD']);
  commitFile(m.desktop, 'f.txt', 'desktop work\n'); // diverged: the watcher merges, then pushes
  // The injection: a reference-transaction hook in the desktop SCRATCH clone. The first time a
  // transaction that updates refs/remotes/origin/main commits (that is the watcher's own fetch),
  // the laptop pushes its second commit. Nothing else in the cycle touches that ref before the push.
  const marker = fwd(path.join(m.dir, 'raced.marker')), hookLog = fwd(path.join(m.dir, 'raced.log'));
  write(path.join(m.desktop, '.git', 'hooks', 'reference-transaction'), `#!/bin/sh
input=$(cat)
[ "$1" = committed ] || exit 0
[ -f "${marker}" ] && exit 0
case "$input" in *" refs/remotes/origin/main"*) ;; *) exit 0 ;; esac
: > "${marker}"
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_PREFIX
git -C "${fwd(m.laptop)}" push -q origin main >> "${hookLog}" 2>&1
echo "raced push exit $?" >> "${hookLog}"
exit 0
`);
  const r = watch(m, m.desktop);
  const remoteMain = gitOk(m.remote, ['rev-parse', 'main']);
  R.note(`Q5 hook log: ${fs.existsSync(hookLog) ? fs.readFileSync(hookLog, 'utf8').trim() : '(none: the injection did not run)'}`);
  R.t('Q5 the race happened: the laptop\'s push ran from inside the watcher\'s fetch (control)', fs.existsSync(path.join(m.dir, 'raced.marker')) && /raced push exit 0/.test(fs.readFileSync(hookLog, 'utf8')));
  R.t('Q5 the watcher merged what it fetched, then its push was REFUSED (non-fast-forward): "push refused (1/3)", exit 0',
    r.status === 0 && /merged 1 commit\(s\) \(merge commit/.test(r.stdout) && /push refused \(1\/3\)/.test(r.stdout), r.out);
  R.t('Q5 the other machine\'s raced commit survives on the remote (it is still the tip)', remoteMain === raced, `remote main ${remoteMain}, raced ${raced}`);
  // Static half: --force-with-lease is NOT caught by the race above, because its lease (origin/main,
  // as fetched) no longer matches the remote and git refuses it. So the push call itself is pinned.
  const pushCalls = fs.readFileSync(WATCH, 'utf8').match(/g\(repo, \[[^\]]*'push'[^\]]*\]\)/g) || [];
  R.t('Q5 static: the watcher has exactly ONE push call, and it carries no force form (--force, -f, --force-with-lease, --force-if-includes, a +refspec)',
    pushCalls.length === 1 && !/force|'-f'|'\+/.test(pushCalls[0]), pushCalls.join('\n') || '(no push call found: the pattern needs updating with the code)');
}

// ---- R8: fetch failing 3 times; and ahead > 30 minutes ----
{
  const m = machines('r8');
  gitOk(m.desktop, ['remote', 'set-url', 'origin', path.join(m.dir, 'no-such-remote.git')]);
  const outs = [watch(m, m.desktop), watch(m, m.desktop), watch(m, m.desktop)];
  R.t('R8 fetch failures 1-2: "fetch failed (n/3)", exit 0', outs[0].status === 0 && /fetch failed \(1\/3\)/.test(outs[0].stdout) && /fetch failed \(2\/3\)/.test(outs[1].stdout), outs.map((o) => o.last).join('\n'));
  R.t('R8 the 3rd failed fetch escalates with the table\'s words, exit 3', outs[2].status === 3 && /^desktop: Can't reach GitHub \(`.+`\); nothing synced since `this watcher started at .+`\.$/.test(outs[2].last), outs[2].out);
  const m2 = machines('r8b');
  write(path.join(m2.remote, 'hooks', 'pre-receive'), '#!/bin/sh\nexit 1\n');
  commitFile(m2.desktop, 'f.txt', 'unpushed\n');
  write(m2.state, JSON.stringify({ [m2.desktop]: { aheadSince: Date.now() - 31 * 60 * 1000, lastSyncAt: '2026-12-09 13:20:00' } }));
  const r = watch(m2, m2.desktop);
  R.t('R8 ahead of GitHub for more than 30 minutes escalates with the fetch row\'s words, exit 3', r.status === 3 && /Can't reach GitHub \(ahead of GitHub for 3\d minutes without a successful push\); nothing synced since `2026-12-09 13:20:00`\./.test(r.last), r.out);
}

// ---- R9: lane worktree notice: in the status line each cycle, the notice once a day, never an exit ----
{
  const m = machines('r9');
  const wt = path.join(m.dir, 'lane-wt');
  gitOk(m.desktop, ['worktree', 'add', '-q', '-b', 'lane', wt]);
  commitFile(wt, 'lane.txt', 'lane work\n');
  let r = watch(m, m.desktop);
  R.t('R9 a lane worktree with an unpushed commit: notice printed, counted in the status line, exit 0',
    r.status === 0 && /notice: `.*lane-wt`: 1 unpushed commits\./.test(r.stdout) && /worktrees: 1 flagged/.test(r.last), r.out);
  r = watch(m, m.desktop);
  R.t('R9 the next cycle the same day: still in the status line, the notice not repeated', r.status === 0 && /worktrees: 1 flagged/.test(r.last) && !/notice:/.test(r.stdout), r.out);
}

// ---- R10: the on-switch (T16's cases), through the watcher itself ----
{
  const m = machines('r10');
  let r = watch(m, m.desktop, [], { now: '2026-12-09T18:30:00-08:00' });
  R.t('R10 past "until" (a forgotten switch): exits 0 with "switched off at"', r.status === 0 && /switched off at .* \(off: expired at/.test(r.last), r.out);
  r = watch(m, m.desktop, [], { now: '2026-12-12T10:00:00-08:00' });
  R.t('R10 a weekend: exits 0, switched off', r.status === 0 && /switched off at .* \(off: weekend\)/.test(r.last), r.out);
  write(m.onFile, '{"by":"x"}');
  r = watch(m, m.desktop);
  R.t('R10 an on-file with no "until": switched off (fails closed)', r.status === 0 && /off: on-file has no valid "until"/.test(r.last), r.out);
  fs.unlinkSync(m.onFile);
  r = watch(m, m.desktop);
  R.t('R10 no on-file: switched off', r.status === 0 && /off: no on-file/.test(r.last), r.out);
}

// ---- R11: unknown state ----
{
  const m = machines('r11');
  commitFile(m.desktop, 'c.txt', 'desktop\n');
  gitOk(m.desktop, ['checkout', '-q', '-b', 'side', 'HEAD~1']); commitFile(m.desktop, 'c.txt', 'side\n'); gitOk(m.desktop, ['checkout', '-q', 'main']);
  const cp = gitOk(m.desktop, ['rev-parse', 'side']);
  git(m.desktop, ['cherry-pick', cp]); // conflicts: CHERRY_PICK_HEAD
  let r = watch(m, m.desktop);
  R.t('R11 a cherry-pick in progress is "Unknown state: ... I touched nothing.", exit 3', r.status === 3 && /^desktop: Unknown state: CHERRY_PICK_HEAD is present \(.+\)\. I touched nothing\.$/.test(r.last), r.out);
  fs.unlinkSync(path.join(m.desktop, '.git', 'CHERRY_PICK_HEAD'));
  r = watch(m, m.desktop);
  R.t('R11 unmerged files with no operation in progress: "Unknown state", exit 3', r.status === 3 && /Unknown state: unmerged files with no merge in progress/.test(r.last), r.out);
}

// ---- R12: --dry-run fetches, logs what it would do, and changes nothing else ----
{
  const m = machines('r12');
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  commitFile(m.desktop, 'f.txt', 'desktop work\n');
  write(path.join(m.desktop, 'untracked.txt'), 'seat draft\n');
  gitOk(m.desktop, ['fetch', '-q']); // the one change dry-run is allowed: fetch. Done first, so the snapshot isolates the rest.
  const before = snapshot(m.desktop), remoteBefore = gitOk(m.remote, ['rev-parse', 'main']);
  let r = watch(m, m.desktop, ['--dry-run']);
  R.t('R12 dry run (behind and ahead): logs WOULD MERGE as a merge commit with the ledger lock it would hold, exit 0', r.status === 0 && /WOULD MERGE 1 commit\(s\) from origin\/main as a merge commit, holding 1 ledger lock/.test(r.stdout), r.out);
  R.t('R12 dry run changed nothing: refs, status, working tree, no MERGE_HEAD, no lock file, remote untouched',
    snapshot(m.desktop) === before && gitOk(m.remote, ['rev-parse', 'main']) === remoteBefore && !fs.existsSync(path.join(m.desktop, 'log.md.lock')));
  gitOk(m.desktop, ['merge', '-q', '--no-edit', 'origin/main']);
  const before2 = snapshot(m.desktop);
  r = watch(m, m.desktop, ['--dry-run']);
  R.t('R12 dry run (only ahead): logs WOULD PUSH 2 commit(s), pushes nothing', r.status === 0 && /WOULD PUSH 2 commit\(s\)/.test(r.stdout) && gitOk(m.remote, ['rev-parse', 'main']) === remoteBefore && snapshot(m.desktop) === before2, r.out);
  gitOk(m.desktop, ['checkout', '-q', '-b', 'off-main']);
  r = watch(m, m.desktop, ['--dry-run']);
  R.t('R12 dry run on an escalation: prints WOULD ESCALATE and carries on (exit 0)', r.status === 0 && /WOULD ESCALATE \(dry run; carrying on\): The shared folder is on `off-main`/.test(r.stdout), r.out);
}

// ---- R13: a ledger lock already held by an appender: never broken; released and retried ----
{
  const m = machines('r13');
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const lock = path.join(m.desktop, 'log.md.lock'); fs.writeFileSync(lock, '');
  const head = gitOk(m.desktop, ['rev-parse', 'HEAD']);
  const r = watch(m, m.desktop);
  R.t('R13 a held ledger lock: the watcher waits ("locked by an appender"), exit 0, merges nothing, and leaves the lock',
    r.status === 0 && /not merging, log\.md\.lock is held by an appender; released my locks \(1\/5\)/.test(r.stdout) && gitOk(m.desktop, ['rev-parse', 'HEAD']) === head && fs.existsSync(lock), r.out);
  fs.unlinkSync(lock);
  const r2 = watch(m, m.desktop);
  R.t('R13 next cycle, lock gone: merges', r2.status === 0 && /merged 1 commit/.test(r2.stdout), r2.out);
}

// ---- R14: locks held during a REAL merge, against a concurrent append-entry.mjs ----
async function r14() {
  const m = machines('r14');
  const appendEntry = path.join(m.dir, 'append-entry.mjs');
  fs.copyFileSync(path.join(SCRIPTS_DIR, 'append-entry.mjs'), appendEntry); // a copy, run in scratch
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop entry (incoming)'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  commitFile(m.desktop, 'f.txt', 'desktop work\n'); // diverged, so the merge is a real merge commit
  const lock = path.join(m.desktop, 'log.md.lock');
  const t0 = Date.now();
  const w = spawn(process.execPath, [WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--state', m.state, '--test-hold-ms', '3000'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let wOut = ''; w.stdout.on('data', (b) => { wOut += b; }); w.stderr.on('data', (b) => { wOut += b; });
  const wDone = new Promise((res) => w.on('close', (code) => res(code)));
  while (!fs.existsSync(lock) && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 20));
  const sawLock = fs.existsSync(lock);
  const entryFile = path.join(m.dir, 'entry.txt'); fs.writeFileSync(entryFile, '- desktop entry appended DURING the merge\n');
  const a0 = Date.now();
  const a = spawn(process.execPath, [appendEntry, path.join(m.desktop, 'log.md'), entryFile], { stdio: ['ignore', 'pipe', 'pipe'] });
  let aOut = ''; a.stdout.on('data', (b) => { aOut += b; }); a.stderr.on('data', (b) => { aOut += b; });
  const aCode = await new Promise((res) => a.on('close', (code) => res(code)));
  const aMs = Date.now() - a0;
  const wCode = await wDone;
  const log = fs.readFileSync(path.join(m.desktop, 'log.md'), 'utf8');
  R.note(`R14 watcher exit ${wCode}; appender exit ${aCode} after ${aMs} ms; lock seen before the append started: ${sawLock}`);
  R.note(`R14 watcher output: ${wOut.trim().split(/\r?\n/).pop()}`);
  R.t('R14 the watcher held the ledger lock while merging (the lock existed when the appender started)', sawLock);
  R.t('R14 the appender WAITED for the lock (took > 1.5 s) and did NOT fail (exit 0)', aCode === 0 && aMs > 1500, `exit ${aCode}, ${aMs} ms, ${aOut}`);
  R.t('R14 the watcher merged (a merge commit) and exited 0', wCode === 0 && /merged 1 commit\(s\) \(merge commit, 1 ledger lock/.test(wOut) && gitOk(m.desktop, ['rev-list', '--parents', '-n1', 'HEAD']).split(' ').length === 3, wOut);
  R.t('R14 no entry lost: the incoming entry is in the merge, and the appended entry is in the file after it, above the canary',
    /- laptop entry \(incoming\)/.test(gitOk(m.desktop, ['show', 'HEAD:log.md'])) && /- laptop entry \(incoming\)[\s\S]*- desktop entry appended DURING the merge[\s\S]*Truncation canary/.test(log), log);
  R.t('R14 the appended entry is an ordinary uncommitted change (nothing reverted it)', /log\.md/.test(gitOk(m.desktop, ['status', '--porcelain'])));
}

// ---- R15: the singleton pidfile ----
async function r15() {
  const m = machines('r15');
  const w = spawn(process.execPath, [WATCH, '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--interval', '60'], { stdio: 'ignore' });
  const t0 = Date.now();
  while (!fs.existsSync(m.pid) && Date.now() - t0 < 10000) await new Promise((r) => setTimeout(r, 20));
  const r = node([WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid]);
  R.t('R15 a second watcher on the same machine refuses to start (exit 2) while the first runs', r.status === 2 && /already running/.test(r.stdout), r.out);
  w.kill();
  await new Promise((res) => w.on('close', res));
  fs.writeFileSync(m.pid, '999999'); // a pidfile left by a dead watcher
  const r2 = node([WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid]);
  R.t('R15 a pidfile left by a dead watcher does not block a new one, and is removed on exit', r2.status === 0 && !fs.existsSync(m.pid), r2.out);
}

// ---- R16: a watcher merge passes through the drafted hooks (git merge runs commit-msg) ----
function r16() {
  const b = fs.mkdtempSync(path.join(base, 'r16-'));
  const { code, remotes, dirs } = buildCode(b);
  const desktop = dirs['evryn-team-workspace'];
  gitOk(desktop, ['config', 'merge.appendonly.driver', `node ${fwd(path.join(code, '_evryn-meta', 'scripts', 'sync', 'appendonly-driver.mjs'))} %O %A %B`]);
  const laptop = path.join(b, 'laptop-team');
  gitOk(b, ['clone', '-q', path.join(remotes, 'evryn-team-workspace.git'), laptop]); // the other machine; no hooks wired
  write(path.join(laptop, TEAM_LEDGER), `# Current state (rebuilt by the standup)\n- one\n- two\n${CANARY}\n`);
  gitOk(laptop, ['commit', '-q', '-m', 'standup', '-m', `Ledger-Rewrite: ${TEAM_LEDGER} (standup-protocol)`, '--', TEAM_LEDGER]);
  gitOk(laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(desktop, 'local.txt'), 'desktop\n'); gitOk(desktop, ['add', 'local.txt']);
  let r = git(desktop, ['commit', '-m', 'local', '--', 'local.txt']);
  const onFile = path.join(b, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  const w = node([WATCH, '--once', '--repo', desktop, '--on-file', onFile, '--test-now', WED, '--pidfile', path.join(b, 'p'), '--state', path.join(b, 's')]);
  R.t('R16 a watcher merge commit bringing in a sanctioned standup rewrite passes the drafted commit-msg hook, and is pushed',
    r.status === 0 && w.status === 0 && /merged 1 commit\(s\) \(merge commit/.test(w.stdout) && /pushed 2 commit/.test(w.stdout), w.out);
  // and a merge the hook refuses is aborted by the watcher, leaving the folder as found
  const m2 = path.join(b, 'laptop2'); gitOk(b, ['clone', '-q', path.join(remotes, 'evryn-team-workspace.git'), m2]);
  appendAboveCanary(path.join(m2, TEAM_LEDGER), '- laptop entry'); gitOk(m2, ['commit', '-q', '-m', 'l', '--', TEAM_LEDGER]); gitOk(m2, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(desktop, TEAM_LEDGER), '- desktop entry'); gitOk(desktop, ['commit', '-q', '-m', 'd', '--', TEAM_LEDGER]);
  // sabotage the scratch drafted hook so commit-msg refuses everything, to drive the "merge stopped part-way" path
  const hook = path.join(code, '_evryn-meta', '.githooks', 'commit-msg');
  const saved = fs.readFileSync(hook, 'utf8');
  fs.writeFileSync(hook, '#!/bin/sh\necho "sync commit-msg: REFUSED. (test sabotage)" >&2\nexit 1\n');
  const headBefore = gitOk(desktop, ['rev-parse', 'HEAD']);
  const w2 = node([WATCH, '--once', '--repo', desktop, '--on-file', onFile, '--test-now', WED, '--pidfile', path.join(b, 'p'), '--state', path.join(b, 's')]);
  fs.writeFileSync(hook, saved);
  R.t('R16 a merge a hook refuses: the watcher aborts ITS OWN merge, escalates "Unknown state", exit 3, folder as found',
    w2.status === 3 && /my merge stopped part-way .*I aborted my own merge, so the folder is as I found it/.test(w2.stdout) && gitOk(desktop, ['rev-parse', 'HEAD']) === headBefore && !fs.existsSync(path.join(desktop, '.git', 'MERGE_HEAD')) && gitOk(desktop, ['status', '--porcelain']) === '', w2.out);
}

// ---- B1 (QCA1 Gate 2): every "behind and not merging" cause is bounded, on one counter ----
function diverged(label) {
  const m = machines(label);
  commitFile(m.laptop, 'c.txt', 'from laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  commitFile(m.desktop, 'f.txt', 'desktop work\n'); // diverged: the merge would be a merge commit
  return m;
}
{ // P2.1's shape: one unrelated file staged
  const m = diverged('b1-staged');
  write(path.join(m.desktop, 'unrelated.txt'), 'a seat staged this\n'); gitOk(m.desktop, ['add', 'unrelated.txt']);
  const outs = []; for (let k = 0; k < 5; k++) outs.push(watch(m, m.desktop));
  R.t('B1 staged (P2.1 shape): cycles 1-4 wait and say why, exit 0', outs.slice(0, 4).every((o, k) => o.status === 0 && o.stdout.includes(`staged changes (unrelated.txt)`) && o.stdout.includes(`(${k + 1}/5)`)), outs.map((o) => o.last).join('\n'));
  R.t('B1 staged: cycle 5 escalates naming the staged file, exit 3', outs[4].status === 3 && /^desktop: `unrelated\.txt` is staged, and git refuses a merge while anything is staged: the other machine's work has not come in for 10 minutes\./.test(outs[4].last), outs[4].out);
  R.t('B1 staged: the seat\'s staging is untouched', gitOk(m.desktop, ['diff', '--cached', '--name-only']) === 'unrelated.txt');
  // dry run says so too
  write(m.state, '{}');
  const d = watch(m, m.desktop, ['--dry-run']);
  R.t('B1 --dry-run checks the index: "WOULD BE REFUSED: staged changes"', d.status === 0 && /WOULD BE REFUSED: staged changes \(unrelated\.txt\)/.test(d.stdout), d.out);
}
{ // control: strictly behind with a staged file is a fast-forward, which git allows
  const m = machines('b1-ff');
  commitFile(m.laptop, 'c.txt', 'from laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'unrelated.txt'), 'staged\n'); gitOk(m.desktop, ['add', 'unrelated.txt']);
  const r = watch(m, m.desktop);
  R.t('B1 control: strictly behind with a staged file still fast-forwards (git allows it), and the staging survives', r.status === 0 && /merged 1 commit\(s\) \(fast-forward/.test(r.stdout) && gitOk(m.desktop, ['diff', '--cached', '--name-only']) === 'unrelated.txt', r.out);
}
{ // P8.1's shape: a ledger lock left behind, 10 minutes old
  const m = machines('b1-stalelock');
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const lock = path.join(m.desktop, 'log.md.lock'); fs.writeFileSync(lock, '');
  const old = new Date(Date.now() - 10 * 60 * 1000); fs.utimesSync(lock, old, old);
  const r = watch(m, m.desktop);
  R.t('B1 a ledger lock older than append-entry\'s 2-minute stale rule (P8.1 shape) escalates at once, exit 3', r.status === 3 && /^desktop: `log\.md\.lock` has been held for `10m \d+s old`, past append-entry\.mjs's 2-minute stale rule, so every merge touching `log\.md` is blocked\. I did not break it\./.test(r.last), r.out);
  R.t('B1 ...and the lock was NOT broken', fs.existsSync(lock));
}
{ // a fresh ledger lock that keeps being held: counted, escalates on cycle 5
  const m = machines('b1-heldlock');
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const lock = path.join(m.desktop, 'log.md.lock');
  const outs = [];
  for (let k = 0; k < 5; k++) { fs.writeFileSync(lock, ''); outs.push(watch(m, m.desktop)); }
  R.t('B1 a ledger lock held at every attempt: cycles 1-4 wait (counted), cycle 5 escalates, exit 3',
    outs.slice(0, 4).every((o) => o.status === 0) && outs[4].status === 3 && /`log\.md\.lock` has been held at every attempt for 10 minutes/.test(outs[4].last), outs.map((o) => o.last).join('\n'));
  fs.unlinkSync(lock);
}
{ // the 20-second hold limit, reached before the merge (made reachable with a test limit)
  const m = machines('b1-holdlimit');
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const head = gitOk(m.desktop, ['rev-parse', 'HEAD']);
  const outs = []; for (let k = 0; k < 5; k++) outs.push(watch(m, m.desktop, ['--test-hold-ms', '400', '--test-hold-limit-ms', '100']));
  R.t('B1 hold limit reached before the merge: released, no merge, lock gone, counted (1/5)', outs[0].status === 0 && /the 0\.1-second lock limit was reached before the merge; released \(1\/5\)/.test(outs[0].stdout) && gitOk(m.desktop, ['rev-parse', 'HEAD']) === head && !fs.existsSync(path.join(m.desktop, 'log.md.lock')), outs[0].out);
  R.t('B1 hold limit: cycle 5 escalates, exit 3', outs[4].status === 3 && /ledger-lock limit was reached before every merge attempt for 10 minutes/.test(outs[4].last), outs[4].out);
}
{ // the counter is one counter, and a merge resets it
  const m = machines('b1-reset');
  commitFile(m.laptop, 'f.txt', 'from laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'overlapping edit\n');
  watch(m, m.desktop); watch(m, m.desktop); // overlap (1/5), (2/5)
  gitOk(m.desktop, ['checkout', '--', 'f.txt']);
  write(path.join(m.desktop, 'g.txt'), 'staged\n'); gitOk(m.desktop, ['add', 'g.txt']);
  commitFile(m.desktop, 'h.txt', 'diverge\n');
  const r3 = watch(m, m.desktop); // a different cause continues the same count
  R.t('B1 a different cause continues the SAME counter (overlap 2 cycles, then staged is 3/5)', r3.status === 0 && /staged changes \(g\.txt\).*\(3\/5\)/.test(r3.stdout), r3.out);
  gitOk(m.desktop, ['reset', '-q', '--', 'g.txt']);
  const r4 = watch(m, m.desktop);
  const st = JSON.parse(fs.readFileSync(m.state, 'utf8'))[m.desktop];
  R.t('B1 a successful merge resets the counter', r4.status === 0 && /merged 1 commit/.test(r4.stdout) && st.stuck === null, r4.out);
}
{ // Q6 (QCA2): the counter also resets when the repo is no longer behind (a seat merged by hand)
  const m = machines('q6');
  commitFile(m.laptop, 'f.txt', 'from laptop 1\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'overlapping edit\n');
  const w1 = watch(m, m.desktop), w2 = watch(m, m.desktop); // overlap (1/5), (2/5)
  gitOk(m.desktop, ['checkout', '--', 'f.txt']); gitOk(m.desktop, ['merge', '-q', '--ff-only', 'origin/main']); // the seat merges by hand
  const up = watch(m, m.desktop); // nothing incoming now
  commitFile(m.laptop, 'f.txt', 'from laptop 2\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'another overlapping edit\n');
  const w3 = watch(m, m.desktop);
  R.t('Q6 two waits, a hand merge, a cycle with nothing incoming, then a NEW wait reads (1/5), not (3/5)',
    /\(1\/5\)/.test(w1.stdout) && /\(2\/5\)/.test(w2.stdout) && /desktop: up to date/.test(up.stdout) && w3.status === 0 && /\(1\/5\)/.test(w3.stdout), [w1.last, w2.last, up.last, w3.last].join('\n'));
}
{ // C2: the escalation's minutes follow the interval
  const m = machines('c2');
  commitFile(m.laptop, 'f.txt', 'from laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'overlapping edit\n');
  let r; for (let k = 0; k < 5; k++) r = watch(m, m.desktop, ['--interval', '60']);
  R.t('C2 with --interval 60 the overlap escalation says 5 minutes, not 10', r.status === 3 && /has been uncommitted for 5 minutes/.test(r.last), r.out);
}
{ // N5: a dry-run cycle leaves .git/index byte-identical (no optional lock, no refresh)
  const m = machines('n5');
  commitFile(m.laptop, 'c.txt', 'from laptop\n'); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const touched = path.join(m.desktop, 'f.txt'); fs.writeFileSync(touched, 'f\n'); // same content, new mtime: a refresh would rewrite the index
  const idx = path.join(m.desktop, '.git', 'index');
  const before = fs.readFileSync(idx); const mtBefore = fs.statSync(idx).mtimeMs;
  const r = watch(m, m.desktop, ['--dry-run']);
  R.t('N5 a dry-run cycle leaves .git/index byte-identical and unrewritten', r.status === 0 && Buffer.compare(before, fs.readFileSync(idx)) === 0 && fs.statSync(idx).mtimeMs === mtBefore, r.out);
}
{ // --switch-on
  const m = machines('switch');
  fs.unlinkSync(m.onFile);
  let r = node([WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--pidfile', m.pid, '--state', m.state, '--test-now', WED, '--switch-on', 'VP Lucas', '--until', '2026-12-09T17:30:00-08:00']);
  const on = fs.existsSync(m.onFile) ? JSON.parse(fs.readFileSync(m.onFile, 'utf8')) : null;
  R.t('switch-on: writes the on-file ({by, until}) and runs a cycle, exit 0', r.status === 0 && on && on.by === 'VP Lucas' && on.until === '2026-12-09T17:30:00-08:00' && /desktop: up to date/.test(r.stdout), r.out);
  for (const [label, now, until, re] of [
    ['a weekend', '2026-12-12T10:00:00-08:00', '2026-12-12T17:00:00-08:00', /weekend/],
    ['an until in the past', WED, '2026-12-09T13:00:00-08:00', /already past/],
    ['an until after 23:59 today', WED, '2026-12-10T09:00:00-08:00', /later than 23:59 today/],
    ['an until that is not a time', WED, 'sixish', /not a time/],
  ]) {
    fs.rmSync(m.onFile, { force: true });
    r = node([WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--pidfile', m.pid, '--test-now', now, '--switch-on', 'x', '--until', until]);
    R.t(`switch-on refuses ${label}: exit 2, nothing written`, r.status === 2 && re.test(r.stdout) && !fs.existsSync(m.onFile), r.out);
  }
}

// ---- Q3 (QCA2; Adm Soren 12.10-4): the ledger gate before every push. Each commit the watcher
// would push must keep the commit-msg hook's ledger rule, by the same code. These scratch clones
// have NO hooks, which is exactly the case the gate is for. ----
function q3machines(label) {
  const dir = fs.mkdtempSync(path.join(base, `${label}-`));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, TEAM_LEDGER), `# Current state\n\n- entry one\n- entry two\n\n${CANARY}\n`);
    write(path.join(d, '.gitattributes'), `${TEAM_LEDGER} merge=appendonly\n`);
    write(path.join(d, 'f.txt'), 'f\n');
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const onFile = path.join(dir, 'on.json');
  write(onFile, JSON.stringify({ by: 'test seat', until: '2026-12-09T18:00:00-08:00' }));
  return { dir, ...m, remote: path.join(dir, 'remote.git'), onFile, state: path.join(dir, 'state.json'), pid: path.join(dir, 'w.pid') };
}
const ledgerOf3 = (d) => path.join(d, TEAM_LEDGER);
function gateRefused(label, m, r, remoteBefore, when = 'before pushing') {
  const re = new RegExp(`^desktop: Ledger check ${when}: commit \`[0-9a-f]{8}\` \\(".*"\\) breaks the ledger rule\\. .*shared/current-state/current-state\\.md.* I merged nothing more and pushed nothing\\.`);
  R.t(`Q3 ${label}: escalates (exit 3) naming the commit and the ledger, and pushes nothing`,
    r.status === 3 && re.test(r.last) && gitOk(m.remote, ['rev-parse', 'main']) === remoteBefore, `${r.out}\nremote ${gitOk(m.remote, ['rev-parse', 'main'])} vs before ${remoteBefore}`);
}
{ // a ledger shrink committed with --no-verify
  const m = q3machines('q3-shrink');
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  write(ledgerOf3(m.desktop), fs.readFileSync(ledgerOf3(m.desktop), 'utf8').replace(/- entry one\r?\n/, '')); // the checkout may be CRLF (core.autocrlf=true)
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'drop an entry', '--', TEAM_LEDGER]);
  gateRefused('a ledger shrink committed with --no-verify', m, watch(m, m.desktop), rb);
  const d = watch(m, m.desktop, ['--dry-run']);
  R.t('Q3 ...and in --dry-run the same shrink is "WOULD ESCALATE", nothing pushed', d.status === 0 && /WOULD ESCALATE \(dry run; carrying on\): Ledger check before pushing/.test(d.stdout) && gitOk(m.remote, ['rev-parse', 'main']) === rb, d.out);
}
{ // a clean `git revert` that removes an entry (the sequencer runs no commit-msg)
  const m = q3machines('q3-revert');
  appendAboveCanary(ledgerOf3(m.desktop), '- a desktop entry'); gitOk(m.desktop, ['commit', '-q', '-m', 'append', '--', TEAM_LEDGER]); gitOk(m.desktop, ['push', '-q', 'origin', 'main']);
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  gitOk(m.desktop, ['revert', '--no-edit', 'HEAD']);
  gateRefused('a clean git revert that removes an entry', m, watch(m, m.desktop), rb);
}
{ // a `git cherry-pick` of a whole-file wipe made on a lane
  const m = q3machines('q3-pick');
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  gitOk(m.desktop, ['checkout', '-q', '-b', 'lane']); write(ledgerOf3(m.desktop), `# wiped\n${CANARY}\n`); gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'wipe', '--', TEAM_LEDGER]);
  gitOk(m.desktop, ['checkout', '-q', 'main']); gitOk(m.desktop, ['cherry-pick', 'lane']);
  gateRefused('a git cherry-pick of a whole-file wipe', m, watch(m, m.desktop), rb);
}
{ // a `git am` of a rewrite
  const m = q3machines('q3-am');
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  gitOk(m.desktop, ['checkout', '-q', '-b', 'lane']); write(ledgerOf3(m.desktop), `# Current state (rebuilt)\n\n- a summary\n\n${CANARY}\n`); gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'rewrite', '--', TEAM_LEDGER]);
  const patch = path.join(m.dir, 'rewrite.patch'); fs.writeFileSync(patch, gitOk(m.desktop, ['format-patch', '-1', '--stdout', 'lane']) + '\n');
  gitOk(m.desktop, ['checkout', '-q', 'main']); gitOk(m.desktop, ['am', '-q', patch]);
  gateRefused('a git am of a rewrite', m, watch(m, m.desktop), rb);
}
{ // behind AND carrying a shrink: the gate runs before the merge, so nothing is merged either
  const m = q3machines('q3-behind');
  appendAboveCanary(ledgerOf3(m.laptop), '- laptop entry'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', TEAM_LEDGER]); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  write(ledgerOf3(m.desktop), fs.readFileSync(ledgerOf3(m.desktop), 'utf8').replace(/- entry two\r?\n/, ''));
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'drop', '--', TEAM_LEDGER]);
  const head = gitOk(m.desktop, ['rev-parse', 'HEAD']);
  const r = watch(m, m.desktop);
  gateRefused('behind and carrying a shrink', m, r, rb, 'before merging');
  R.t('Q3 ...and merged nothing (HEAD unchanged, no merge state)', gitOk(m.desktop, ['rev-parse', 'HEAD']) === head && !fs.existsSync(path.join(m.desktop, '.git', 'MERGE_HEAD')));
}
{ // a sanctioned standup rewrite (archive of HEAD's copy + the label) pushes
  const m = q3machines('q3-standup');
  const arch = 'shared/current-state/archive/2026.12.09T09.00-08.00.md';
  write(path.join(m.desktop, arch), git(m.desktop, ['show', `HEAD:${TEAM_LEDGER}`]).stdout);
  write(ledgerOf3(m.desktop), `# Current state (rebuilt by the standup)\n\n- new summary\n\n${CANARY}\n`);
  gitOk(m.desktop, ['add', arch]);
  gitOk(m.desktop, ['commit', '-q', '-m', 'standup', '-m', `Ledger-Rewrite: ${TEAM_LEDGER} (standup-protocol)`, '--', TEAM_LEDGER, arch]);
  const r = watch(m, m.desktop);
  R.t('Q3 a sanctioned standup rewrite (archive + label) passes the gate and is pushed', r.status === 0 && /pushed 1 commit\(s\)/.test(r.stdout) && gitOk(m.remote, ['rev-parse', 'main']) === gitOk(m.desktop, ['rev-parse', 'HEAD']), r.out);
  // control: the same rewrite WITHOUT the archive is refused (the gate reads the archive rule too)
  const m2 = q3machines('q3-standup-noarch');
  const rb2 = gitOk(m2.remote, ['rev-parse', 'main']);
  write(ledgerOf3(m2.desktop), `# Current state (rebuilt by the standup)\n\n- new summary\n\n${CANARY}\n`);
  gitOk(m2.desktop, ['commit', '-q', '--no-verify', '-m', 'standup', '-m', `Ledger-Rewrite: ${TEAM_LEDGER} (standup-protocol)`, '--', TEAM_LEDGER]);
  const r2 = watch(m2, m2.desktop);
  R.t('Q3 control: the same labelled rewrite with NO archive copy is refused by the gate', r2.status === 3 && /no archive copy of what it replaces/.test(r2.last) && gitOk(m2.remote, ['rev-parse', 'main']) === rb2, r2.out);
}
{ // F3 (QCA3's W6): the gate reads each commit's OWN .gitattributes (check-attr --source), not the
  // working tree's. The ledger line is deleted only in the working tree, then a wipe is committed.
  const m = q3machines('q3-attrs-worktree');
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  write(path.join(m.desktop, '.gitattributes'), '# the ledger line removed in the working tree only, never committed\n');
  write(ledgerOf3(m.desktop), `# wiped\n${CANARY}\n`); gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'wipe', '--', TEAM_LEDGER]);
  gateRefused('(F3, W6) with the attribute line deleted only in the working tree, a committed wipe', m, watch(m, m.desktop), rb);
  gitOk(m.desktop, ['checkout', '--', '.gitattributes']);
}
{ // F3 (QCA3's W7): the archive lookup is scoped to the protocol's archive folder. A byte-equal
  // copy of HEAD's ledger in archive-old/ is not an archive copy.
  const m = q3machines('q3-archive-old');
  const rb = gitOk(m.remote, ['rev-parse', 'main']);
  const out = 'shared/current-state/archive-old/copy.md';
  write(path.join(m.desktop, out), git(m.desktop, ['show', `HEAD:${TEAM_LEDGER}`]).stdout);
  write(ledgerOf3(m.desktop), `# Current state (rebuilt)\n\n- summary\n\n${CANARY}\n`);
  gitOk(m.desktop, ['add', out]);
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'rebuild', '-m', `Ledger-Rewrite: ${TEAM_LEDGER} (standup-protocol)`, '--', TEAM_LEDGER, out]);
  const r = watch(m, m.desktop);
  gateRefused('(F3, W7) a labelled rewrite whose byte-equal copy sits in archive-old/ (outside the archive folder)', m, r, rb);
  R.t('Q3 (F3, W7) ...and the escalation says "no archive copy"', /no archive copy of what it replaces/.test(r.last), r.out);
}
{ // a clean merge (both machines append) is merged and pushed; the other machine's sanctioned rewrite arrives and is pushed past
  const m = q3machines('q3-merge');
  appendAboveCanary(ledgerOf3(m.laptop), '- laptop entry'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', TEAM_LEDGER]); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(ledgerOf3(m.desktop), '- desktop entry'); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', TEAM_LEDGER]);
  const r = watch(m, m.desktop);
  const t = fs.readFileSync(ledgerOf3(m.desktop), 'utf8');
  R.t('Q3 a clean merge of both machines\' appends passes the gate: merged, pushed, both entries kept',
    r.status === 0 && /merged 1 commit\(s\) \(merge commit/.test(r.stdout) && /pushed 2 commit\(s\)/.test(r.stdout) && t.includes('- laptop entry') && t.includes('- desktop entry') && gitOk(m.remote, ['rev-parse', 'main']) === gitOk(m.desktop, ['rev-parse', 'HEAD']), r.out);
  // the laptop rebuilds at a standup and pushes; the desktop has a local commit, so the watcher's merge commit takes it whole
  const arch = 'shared/current-state/archive/2026.12.09T10.00-08.00.md';
  gitOk(m.laptop, ['pull', '-q', '--no-rebase', 'origin', 'main']);
  write(path.join(m.laptop, arch), git(m.laptop, ['show', `HEAD:${TEAM_LEDGER}`]).stdout);
  write(ledgerOf3(m.laptop), `# Current state (rebuilt on the laptop)\n\n- summary\n\n${CANARY}\n`);
  gitOk(m.laptop, ['add', arch]);
  gitOk(m.laptop, ['commit', '-q', '-m', 'standup', '-m', `Ledger-Rewrite: ${TEAM_LEDGER} (standup-protocol)`, '--', TEAM_LEDGER, arch]); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  commitFile(m.desktop, 'f.txt', 'unrelated desktop work\n');
  const r2 = watch(m, m.desktop);
  R.t('Q3 the watcher\'s own merge of the other machine\'s sanctioned standup rewrite (no label on the merge) passes the gate and is pushed',
    r2.status === 0 && /merged 1 commit\(s\) \(merge commit/.test(r2.stdout) && /pushed 2 commit\(s\)/.test(r2.stdout) && gitOk(m.remote, ['rev-parse', 'main']) === gitOk(m.desktop, ['rev-parse', 'HEAD']), r2.out);
}

// ---- Q4: a --switch-on refused because a watcher is already running leaves its on-file untouched ----
async function q4() {
  const m = machines('q4');
  write(m.onFile, JSON.stringify({ by: 'FIRST seat', until: '2026-12-09T17:00:00-08:00' }));
  const w = spawn(process.execPath, [WATCH, '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--interval', '60'], { stdio: 'ignore' });
  const t0 = Date.now();
  while (!fs.existsSync(m.pid) && Date.now() - t0 < 10000) await new Promise((r) => setTimeout(r, 20));
  const before = fs.readFileSync(m.onFile, 'utf8');
  const r = node([WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--switch-on', 'SECOND seat', '--until', '2026-12-09T23:00:00-08:00']);
  const after = fs.readFileSync(m.onFile, 'utf8');
  w.kill();
  await new Promise((res) => w.on('close', res));
  R.t('Q4 a second --switch-on while a watcher runs: exit 2, the running watcher\'s on-file untouched, and it says so',
    r.status === 2 && after === before && /already running/.test(r.stdout) && /the on-file was not touched/.test(r.stdout) && !/switched on by SECOND/.test(r.stdout), `${r.out}\nbefore: ${before}\nafter:  ${after}`);
}

await r14();
await r15();
await q4();
r16();
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
