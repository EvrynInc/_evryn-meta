#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// watch.mjs: the Sync Watcher (piece 1). Keeps this machine's shared folders in step with GitHub
// while someone awake has switched it on, and stops to tell that seat about anything unusual.
//
//   node _evryn-meta/scripts/sync/watch.mjs [--switch-on "<seat name>" --until <ISO time>]
//        [--repo <folder>]... [--on-file <path>] [--dry-run] [--once] [--interval <seconds>]
//        [--state <file>] [--pidfile <file>]
//
// HOW IT RUNS (Phase 3 §(i) 7): as a background command inside the switching seat's own session,
// so it dies with that seat and its exit wakes that seat. It runs only while the on-file is valid
// (T16): a JSON file {"by": "<seat>", "until": "<ISO time>"}, on a weekday, before `until`.
// Anything else is off: it exits 0 printing "switched off at <time>".
// `--switch-on "<seat>" --until <time>` writes that file and then runs as normal (one command
// instead of a hand-written file). It refuses (exit 2, nothing written) on a weekend, or an `until`
// that is in the past or later than 23:59 today.
//
// DEFAULTS, resolved from this script's own location (never one machine's paths): the repos are
// the _evryn-meta MAIN folder (found through the shared .git folder, so running it from a worktree
// still watches main) and its sibling evryn-team-workspace. The on-file defaults to
// <_evryn-meta>/.git/sync-watch-on.json and the pidfile to <_evryn-meta>/.git/sync-watch.pid:
// inside .git, so neither is tracked or shows in `git status`, and each machine has its own.
//
// EACH CYCLE (~2 minutes), PER REPO, in this order:
//   1. escalation checks: a merge/rebase in progress; off `main`; a stale index.lock; unknown state
//   2. fetch, holding no locks
//   3. if behind: take the ledger locks, dry-run with `git merge-tree`, and merge only when the
//      dry run is clean: a fast-forward when strictly behind, otherwise
//      `git merge --no-edit origin/main` (a merge commit with no content of its own). It does
//      NOT merge, and waits, when an uncommitted file overlaps the incoming change, when anything
//      is staged (git refuses a merge commit over a staged index), when a ledger lock is held by
//      someone else, when the 20-second hold limit is reached first, or when git refuses to start.
//      ALL of those count on ONE counter, reset only by a merge (or by no longer being behind),
//      and at 5 cycles it escalates, naming the cause (QCA1 Gate 2, B1). A ledger lock older than
//      append-entry.mjs's 2-minute stale rule escalates at once; it is never broken.
//   4. release the locks (in a finally)
//   5. push `main` if ahead: plain `git push origin main`, never forced
// THE LEDGER GATE runs before 3 (when ahead and behind) and before 5: every commit in
// origin/main..HEAD must keep the commit-msg hook's ledger rule, by the same code; a failure
// escalates, merging nothing more and pushing nothing (QCA2's Q3; see ledgerGate below).
// plus a status line per repo, and once a day a notice for lane worktrees with unpushed commits
// or idle 3+ days (a notice, never an exit).
//
// ESCALATION: prints the Phase 3 §(ii) message as the LAST line of output and exits 3, leaving the
// folder exactly as it found it. In --dry-run an escalation is printed as "WOULD ESCALATE" and the
// watcher carries on, so a shadow day keeps collecting predictions.
//
// --dry-run's guarantee, stated exactly (QCA1 Gate 2, N5): it fetches, and then makes NO ref,
// working-tree or merge-state change. It is not byte-silent inside .git: `git merge-tree
// --write-tree` writes loose objects. Every `git status` it runs uses --no-optional-locks, so it
// neither rewrites .git/index nor takes index.lock out from under a seat's `git add`.
//
// IT NEVER: rebases, resets, checks out, stashes, commits content, force-pushes, deletes a lock
// (index.lock or a ledger lock), or resolves a conflict. The one undo it does is `git merge --abort`
// of a merge IT started that stopped part-way (a hook refused it, or git hit a surprise the dry
// run did not predict), which is what puts the folder back as it found it.
//
// LEDGER LOCKS: a ledger is a tracked file whose `merge` attribute is `appendonly`
// (scripts/sync/lib/ledger.mjs; .gitattributes is the only list). Before a merge the watcher takes
// <file>.lock for each ledger the incoming change touches, exactly as append-entry.mjs does
// (exclusive create, `wx`), so an append waits for the merge instead of racing it. A lock already
// held is never broken: everything held is released and the merge waits (counted, see 3). The
// hold, first lock to last release, never exceeds 20 seconds before the merge starts (Phase 2 §7
// F3), far under append-entry.mjs's 30-second wait and 2-minute stale rule.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { firstLedgerViolation, ledgersAmong, runGit } from './lib/ledger.mjs';

export const STALE_INDEX_LOCK_MS = 2 * 60 * 1000;
export const HOLD_LIMIT_MS = 20 * 1000;
export const STUCK_CYCLES = 5;               // behind and not merging, for ANY reason, this many cycles: escalate
export const STALE_LEDGER_LOCK_MS = 2 * 60 * 1000; // append-entry.mjs's own stale rule
export const PUSH_REFUSED_CYCLES = 3;
export const FETCH_FAIL_CYCLES = 3;
export const AHEAD_STALE_MS = 30 * 60 * 1000;
export const WORKTREE_IDLE_DAYS = 3;

// ---------- the on-switch (T16, kept as proven) ----------
export function switchState(onfile, now = new Date()) {
  let on;
  try { on = JSON.parse(fs.readFileSync(onfile, 'utf8')); } catch { return { run: false, why: 'off: no on-file' }; }
  const until = new Date(on.until);
  if (isNaN(until)) return { run: false, why: 'off: on-file has no valid "until"' };
  const day = now.getDay();
  if (day === 0 || day === 6) return { run: false, why: 'off: weekend' };
  if (now >= until) return { run: false, why: `off: expired at ${on.until}` };
  return { run: true, why: `on until ${on.until}, switched by ${on.by}` };
}

class Escalation extends Error {
  constructor(message) { super(message); this.escalation = true; }
}

const stamp = (d = new Date()) => d.toLocaleString('sv-SE');
const fwd = (p) => p.replace(/\\/g, '/');

function g(cwd, args) { return runGit(cwd, args); }
function gOk(cwd, args, what) {
  const r = runGit(cwd, args);
  if (r.status !== 0) throw new Error(`${what || `git ${args.join(' ')}`} failed: ${(r.stderr || r.stdout).trim().split('\n')[0]}`);
  return r.stdout;
}
const firstLine = (s) => (s || '').trim().split(/\r?\n/).filter(Boolean)[0] || '(no message)';

function statusSummary(cwd) {
  const r = g(cwd, ['--no-optional-locks', 'status', '--short', '--branch']);
  return (r.stdout || r.stderr).trim().split(/\r?\n/).slice(0, 6).join(' | ') || '(empty status)';
}

// Machine-wide count of git.exe processes, reported as CONTEXT in the stale-lock message only.
// Gate 0 found it is almost never zero on this machine, so it decides nothing.
function gitProcessCount() {
  if (process.platform !== 'win32') return 'unknown';
  // SEALED-EXEC: followed 2026-08-11 — tasklist.exe is a Windows system binary (System32); no registry.
  const r = spawnSync('tasklist', ['/FI', 'IMAGENAME eq git.exe', '/FO', 'CSV', '/NH'], { encoding: 'utf8' });
  if (r.status !== 0) return 'unknown';
  return String((r.stdout || '').split(/\r?\n/).filter((l) => l.startsWith('"git.exe"')).length);
}

function fmtAge(ms) {
  const m = Math.floor(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m old` : `${m}m ${Math.floor((ms % 60000) / 1000)}s old`;
}

// Parse `git status --porcelain=v1 -z` into the paths it names (both sides of a rename).
function dirtyPaths(cwd) {
  // --no-optional-locks: a plain `git status` refreshes and rewrites .git/index under index.lock,
  // which can make a seat's own `git add` fail at that instant (QCA1 Gate 2, N5).
  const out = gOk(cwd, ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all'], 'git status');
  const f = out.split('\0');
  const paths = [];
  for (let k = 0; k < f.length; k++) {
    const e = f[k];
    if (!e) continue;
    const xy = e.slice(0, 2), p = e.slice(3);
    paths.push(p);
    if (xy[0] === 'R' || xy[0] === 'C') { paths.push(f[k + 1]); k++; }
  }
  return paths;
}

function sleepMs(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }

// ---------- one repo, one cycle ----------
// Returns { status, notices } or throws an Escalation. `st` is this repo's state across cycles.
export function cycleRepo(repo, st, opts) {
  const now = opts.now || new Date();
  const name = path.basename(repo);
  const notices = [];

  const top = g(repo, ['rev-parse', '--show-toplevel']);
  if (top.status !== 0) throw new Escalation(`Unknown state: not a git repository (${repo}). I touched nothing.`);
  const gitDir = gOk(repo, ['rev-parse', '--path-format=absolute', '--git-dir']).trim();

  // 1a. a merge or rebase in progress (checked before the branch: a rebase detaches HEAD)
  if (fs.existsSync(path.join(gitDir, 'MERGE_HEAD')) || fs.existsSync(path.join(gitDir, 'rebase-merge')) || fs.existsSync(path.join(gitDir, 'rebase-apply'))) {
    throw new Escalation('A merge/rebase is in progress in the shared folder. I touched nothing.');
  }
  for (const other of ['CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG']) {
    if (fs.existsSync(path.join(gitDir, other))) throw new Escalation(`Unknown state: ${other} is present (${statusSummary(repo)}). I touched nothing.`);
  }
  // 1b. off main
  const br = g(repo, ['symbolic-ref', '--short', '-q', 'HEAD']);
  const branch = br.status === 0 ? br.stdout.trim() : `(detached HEAD at ${g(repo, ['rev-parse', '--short', 'HEAD']).stdout.trim()})`;
  if (branch !== 'main') throw new Escalation(`The shared folder is on \`${branch}\`, not \`main\`. Someone checked out; I touched nothing.`);
  // 1c. index.lock: stale (> 2 min, in THIS repo) escalates; fresh means a seat is committing now
  const indexLock = path.join(gitDir, 'index.lock');
  if (fs.existsSync(indexLock)) {
    let age = 0;
    try { age = now - fs.statSync(indexLock).mtimeMs; } catch { /* released meanwhile */ }
    if (age > STALE_INDEX_LOCK_MS) {
      throw new Escalation(`Stale \`index.lock\` (\`${fmtAge(age)}\`; ${gitProcessCount()} git.exe process(es) running machine-wide, which may be unrelated): every commit here is blocked. Clear it with \`rm "${fwd(indexLock)}"\` once you have checked that no git command is running in this folder.`);
    }
    if (age > 0) return { status: 'busy: a git command holds index.lock; skipped this cycle', notices };
  }
  // 1d. unknown state: unmerged entries with no merge in progress, or an unborn HEAD
  if (g(repo, ['rev-parse', '-q', '--verify', 'HEAD']).status !== 0) throw new Escalation(`Unknown state: ${statusSummary(repo)}. I touched nothing.`);
  if (g(repo, ['ls-files', '-u']).stdout.trim()) throw new Escalation(`Unknown state: unmerged files with no merge in progress (${statusSummary(repo)}). I touched nothing.`);

  // 2. fetch, holding no locks
  const fe = g(repo, ['fetch', '--quiet', 'origin']);
  if (fe.status !== 0) {
    st.fetchFails = (st.fetchFails || 0) + 1;
    st.lastFetchError = firstLine(fe.stderr || fe.stdout);
    if (st.fetchFails >= FETCH_FAIL_CYCLES) {
      throw new Escalation(`Can't reach GitHub (\`${st.lastFetchError}\`); nothing synced since \`${st.lastSyncAt || `this watcher started at ${opts.startedAt}`}\`.`);
    }
    return { status: `fetch failed (${st.fetchFails}/${FETCH_FAIL_CYCLES}): ${st.lastFetchError}`, notices };
  }
  st.fetchFails = 0;
  if (g(repo, ['rev-parse', '-q', '--verify', 'refs/remotes/origin/main']).status !== 0) {
    throw new Escalation(`Unknown state: there is no origin/main after a fetch (${statusSummary(repo)}). I touched nothing.`);
  }

  const count = (range) => Number(gOk(repo, ['rev-list', '--count', range]).trim());
  let behind = count('HEAD..origin/main');
  let ahead = count('origin/main..HEAD');
  const parts = [];

  // THE LEDGER GATE (QCA2's Q3, Adm Soren 12.10-4): every commit this machine would push
  // (origin/main..HEAD) must keep the same ledger rule the commit-msg hook applies, checked against
  // its own parent(s) by the same code (checkLedgerCommit in lib/ledger.mjs). It catches what no
  // hook sees: `git am`, a clean revert or cherry-pick (the sequencer runs no commit-msg), and
  // `--no-verify`. On a failure: merge nothing more, push nothing, escalate. Read-only.
  const ledgerGate = (when) => {
    const v = firstLedgerViolation(repo, 'origin/main..HEAD');
    if (!v) return;
    const why = [v.refusal[0], ...v.refusal.filter((l) => l.startsWith('- '))].join(' ');
    throw new Escalation(`Ledger check ${when}: commit \`${v.commit.slice(0, 8)}\` ("${v.subject}") breaks the ledger rule. ${why} I merged nothing more and pushed nothing. Restore the ledger in a NEW commit (append, never rewrite), then I push on my next cycle.`);
  };
  if (ahead > 0 && behind > 0) ledgerGate('before merging');

  // 3. behind: every reason not to merge counts on ONE counter (QCA1 Gate 2, B1), reset only by
  // a successful merge (or by no longer being behind). At STUCK_CYCLES it escalates, naming why.
  if (behind === 0) st.stuck = null;
  if (behind > 0) {
    const incoming = gOk(repo, ['diff', '--name-only', '-z', 'HEAD...origin/main']).split('\0').filter(Boolean);
    const kind = ahead === 0 ? 'fast-forward' : 'merge commit';
    const minutes = Math.round((STUCK_CYCLES * (opts.interval || 120)) / 60);
    const list = (xs) => xs.map((p) => `\`${p}\``).join(', ');
    const plural = (xs, one, many) => (xs.length > 1 ? many : one);
    const stuck = (cause, detail, escalation) => {
      st.stuck = { cycles: (st.stuck ? st.stuck.cycles : 0) + 1, cause };
      if (st.stuck.cycles >= STUCK_CYCLES) throw new Escalation(escalation);
      return { status: `behind ${behind}: not merging, ${detail} (${st.stuck.cycles}/${STUCK_CYCLES})`, notices };
    };

    // (a) an uncommitted file overlaps the incoming change
    const dirty = new Set(dirtyPaths(repo));
    const overlap = incoming.filter((p) => dirty.has(p));
    if (overlap.length) {
      return stuck('overlap', `${overlap.join(', ')} uncommitted and incoming`,
        `${list(overlap)} ${plural(overlap, 'has', 'have')} been uncommitted for ${minutes} minutes and ${plural(overlap, 'blocks', 'block')} a merge from the other machine. Commit or release ${plural(overlap, 'it', 'them')}.`);
    }
    // (b) anything staged: git refuses a merge commit over a staged index (a fast-forward is fine)
    if (ahead > 0) {
      const staged = gOk(repo, ['--no-optional-locks', 'diff', '--cached', '--name-only', '-z', 'HEAD']).split('\0').filter(Boolean);
      if (staged.length) {
        return stuck('staged', `${opts.dryRun ? 'WOULD BE REFUSED: staged changes' : 'staged changes'} (${staged.join(', ')}); git refuses a merge while anything is staged`,
          `${list(staged)} ${plural(staged, 'is', 'are')} staged, and git refuses a merge while anything is staged: the other machine's work has not come in for ${minutes} minutes. Commit ${plural(staged, 'it', 'them')} (by path) or unstage ${plural(staged, 'it', 'them')} (git restore --staged -- <path>).`);
      }
    }
    const conflictEscalation = (out) => {
      const files = out.trim().split(/\r?\n/).slice(1).filter(Boolean);
      return new Escalation(`Conflict predicted in \`${files.join('`, `')}\` against GitHub's \`main\`. I merged nothing. The owner resolves it in a separate worktree: merge origin/main there, resolve, and push; I pick it up on my next cycle.`);
    };
    const ledgers = ledgersAmong(repo, incoming, { cached: true });

    if (opts.dryRun) {
      const mt = g(repo, ['merge-tree', '--write-tree', '--name-only', '--no-messages', 'HEAD', 'origin/main']);
      if (mt.status === 1) throw conflictEscalation(mt.stdout);
      if (mt.status !== 0) throw new Error(`git merge-tree failed: ${firstLine(mt.stderr)}`);
      for (const l of ledgers) {
        const lockPath = path.join(top.stdout.trim(), l) + '.lock';
        if (fs.existsSync(lockPath)) parts.push(`WOULD WAIT: ${l}.lock is held (${fmtAge(Date.now() - fs.statSync(lockPath).mtimeMs)})`);
      }
      parts.push(`WOULD MERGE ${behind} commit(s) from origin/main as a ${kind}${ledgers.length ? `, holding ${ledgers.length} ledger lock(s)` : ''}`);
    } else {
      const held = [];
      const holdLimit = opts.holdLimitMs ?? HOLD_LIMIT_MS;
      let t0 = 0, holdMs = 0;
      try {
        for (const l of ledgers) {
          const lockPath = path.join(top.stdout.trim(), l) + '.lock';
          try {
            fs.closeSync(fs.openSync(lockPath, 'wx'));
          } catch (err) {
            if (err.code !== 'EEXIST' && err.code !== 'EPERM') throw err;
            // (c) a ledger lock someone else holds: never broken. Past append-entry.mjs's own stale
            // rule (2 minutes) nobody is coming back for it, so that is an escalation, not a wait.
            let age = 0;
            try { age = Date.now() - fs.statSync(lockPath).mtimeMs; } catch { /* released meanwhile */ }
            if (age > STALE_LEDGER_LOCK_MS) {
              throw new Escalation(`\`${l}.lock\` has been held for \`${fmtAge(age)}\`, past append-entry.mjs's 2-minute stale rule, so every merge touching \`${l}\` is blocked. I did not break it. If no append is running, remove it: \`rm "${fwd(lockPath)}"\`.`);
            }
            return stuck('ledger-lock', `${l}.lock is held by an appender; released my locks`,
              `\`${l}.lock\` has been held at every attempt for ${minutes} minutes, so the other machine's work has not come in. Check what is appending to \`${l}\`.`);
          }
          held.push(lockPath);
          if (!t0) t0 = Date.now();
        }
        if (opts.testHoldMs) sleepMs(Math.min(opts.testHoldMs, HOLD_LIMIT_MS)); // test-only: widen the window

        const mt = g(repo, ['merge-tree', '--write-tree', '--name-only', '--no-messages', 'HEAD', 'origin/main']);
        if (mt.status === 1) throw conflictEscalation(mt.stdout);
        if (mt.status !== 0) throw new Error(`git merge-tree failed: ${firstLine(mt.stderr)}`);
        // (d) the hold limit (Phase 2 §7 F3): reached before the merge starts, release and retry
        if (t0 && Date.now() - t0 > holdLimit) {
          return stuck('hold-limit', `the ${holdLimit / 1000}-second lock limit was reached before the merge; released`,
            `The ${holdLimit / 1000}-second ledger-lock limit was reached before every merge attempt for ${minutes} minutes (the dry run is too slow here), so the other machine's work has not come in.`);
        }
        const m = ahead === 0
          ? g(repo, ['merge', '--ff-only', '--quiet', 'origin/main'])
          : g(repo, ['merge', '--no-edit', '--quiet', 'origin/main']);
        if (m.status !== 0) {
          if (fs.existsSync(path.join(gitDir, 'MERGE_HEAD'))) {
            const why = firstLine((m.stderr + '\n' + m.stdout).split(/\r?\n/).filter((l) => /REFUSED|CONFLICT|error|fatal/i.test(l)).join('\n') || m.stderr || m.stdout);
            const ab = g(repo, ['merge', '--abort']);
            throw new Escalation(`Unknown state: my merge stopped part-way (${why}); ${ab.status === 0 ? 'I aborted my own merge, so the folder is as I found it' : `and \`git merge --abort\` failed (${firstLine(ab.stderr)}): the folder is MID-MERGE`}. ${statusSummary(repo)}.`);
          }
          // (e) git refused before starting, for a reason the checks above did not see
          const why = firstLine(m.stderr || m.stdout);
          return stuck('refused', `git refused the merge before starting (${why})`,
            `git has refused to merge the other machine's work for ${minutes} minutes (\`${why}\`). ${statusSummary(repo)}.`);
        }
        st.stuck = null;
        parts.push(`merged ${behind} commit(s) (${kind}${ledgers.length ? `, ${ledgers.length} ledger lock(s)` : ''})`);
      } finally {
        for (const p of held) { try { fs.unlinkSync(p); } catch { /* already gone */ } }
        if (t0) { holdMs = Date.now() - t0; st.lastHoldMs = holdMs; }
      }
      if (held.length) parts.push(`locks held ${holdMs} ms`);
      behind = count('HEAD..origin/main');
      ahead = count('origin/main..HEAD');
    }
  }

  // 5. push main if ahead (and no longer behind: a push while behind is refused by GitHub anyway)
  if (ahead > 0 && behind === 0) {
    ledgerGate('before pushing');
    if (opts.dryRun) {
      parts.push(`WOULD PUSH ${ahead} commit(s)`);
    } else {
      const p = g(repo, ['push', '--quiet', 'origin', 'main']);
      if (p.status !== 0) {
        st.pushRefused = (st.pushRefused || 0) + 1;
        const reason = firstLine(p.stderr || p.stdout);
        if (st.pushRefused >= PUSH_REFUSED_CYCLES) throw new Escalation(`\`main\` won't push (\`${reason}\`); this machine is \`${ahead}\` commits ahead.`);
        parts.push(`push refused (${st.pushRefused}/${PUSH_REFUSED_CYCLES}): ${reason}`);
      } else {
        st.pushRefused = 0;
        parts.push(`pushed ${ahead} commit(s)`);
        ahead = 0;
      }
    }
  }
  if (!opts.dryRun) {
    if (ahead === 0 && behind === 0) { st.lastSyncAt = stamp(now); st.aheadSince = null; }
    else if (ahead > 0 && !st.aheadSince) st.aheadSince = now.getTime();
    if (ahead > 0 && st.aheadSince && now.getTime() - st.aheadSince > AHEAD_STALE_MS) {
      throw new Escalation(`Can't reach GitHub (ahead of GitHub for ${Math.round((now.getTime() - st.aheadSince) / 60000)} minutes without a successful push); nothing synced since \`${st.lastSyncAt || `this watcher started at ${opts.startedAt}`}\`.`);
    }
  }
  if (!parts.length) parts.push(behind === 0 && ahead === 0 ? 'up to date' : `ahead ${ahead}, behind ${behind}`);

  // lane worktrees: status-line count every cycle, full notice once a day (never an exit)
  const flagged = laneWorktrees(repo, now);
  if (flagged.length) parts.push(`worktrees: ${flagged.length} flagged`);
  const today = now.toLocaleDateString('sv-SE');
  if (flagged.length && st.lastNoticeDay !== today) {
    for (const w of flagged) notices.push(`notice: \`${w.path}\`: ${w.what}.`);
    st.lastNoticeDay = today;
  }
  return { status: parts.join('; '), notices };
}

function laneWorktrees(repo, now) {
  const r = g(repo, ['worktree', 'list', '--porcelain']);
  if (r.status !== 0) return [];
  const out = [];
  const blocks = r.stdout.split(/\r?\n\r?\n/);
  for (const b of blocks.slice(1)) { // the first block is the main folder
    const wt = (b.match(/^worktree (.+)$/m) || [])[1];
    const ref = (b.match(/^branch (.+)$/m) || [])[1];
    if (!wt || !ref || /^prunable/m.test(b)) continue;
    const unpushed = Number(g(repo, ['rev-list', '--count', ref, '--not', '--remotes']).stdout.trim() || 0);
    const t = Number(g(repo, ['log', '-1', '--format=%ct', ref]).stdout.trim() || 0);
    const idle = t ? Math.floor((now.getTime() / 1000 - t) / 86400) : 0;
    const what = [unpushed ? `${unpushed} unpushed commits` : null, idle >= WORKTREE_IDLE_DAYS ? `idle ${idle} days` : null].filter(Boolean).join(' / ');
    if (what) out.push({ path: fwd(wt), what });
  }
  return out;
}

// ---------- command line ----------
function parseArgs(argv) {
  const o = { repos: [], dryRun: false, once: false, interval: 120 };
  for (let k = 0; k < argv.length; k++) {
    const a = argv[k];
    const val = () => { if (k + 1 >= argv.length) throw new Error(`${a} needs a value`); return argv[++k]; };
    if (a === '--repo') o.repos.push(path.resolve(val()));
    else if (a === '--on-file') o.onFile = path.resolve(val());
    else if (a === '--dry-run') o.dryRun = true;
    else if (a === '--once') o.once = true;
    else if (a === '--interval') o.interval = Number(val());
    else if (a === '--state') o.stateFile = path.resolve(val());
    else if (a === '--pidfile') o.pidfile = path.resolve(val());
    else if (a === '--switch-on') o.switchOn = val();
    else if (a === '--until') o.until = val();
    else if (a === '--test-hold-ms') o.testHoldMs = Number(val()); // test-only
    else if (a === '--test-hold-limit-ms') o.holdLimitMs = Number(val()); // test-only: reach the hold-limit path
    else if (a === '--test-now') o.testNow = new Date(val());      // test-only: the clock for this run
    else throw new Error(`unknown argument ${a}`);
  }
  return o;
}

function defaults(o) {
  // Locate _evryn-meta only when a default is actually needed, so a watcher given every path
  // explicitly does not depend on where this script sits.
  if (o.repos.length && o.onFile && o.pidfile) return o;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const common = gOk(here, ['rev-parse', '--path-format=absolute', '--git-common-dir'], 'locating _evryn-meta').trim();
  const metaMain = path.dirname(common);
  if (!o.repos.length) o.repos = [metaMain, path.join(path.dirname(metaMain), 'evryn-team-workspace')];
  if (!o.onFile) o.onFile = path.join(common, 'sync-watch-on.json');
  if (!o.pidfile) o.pidfile = path.join(common, 'sync-watch.pid');
  return o;
}

function takePidfile(file) {
  for (let tries = 0; tries < 2; tries++) {
    try {
      fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
      return true;
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      const pid = Number(fs.readFileSync(file, 'utf8').trim());
      let alive = false;
      try { process.kill(pid, 0); alive = true; } catch { alive = false; }
      if (alive && pid !== process.pid) return false;
      fs.unlinkSync(file); // left behind by a watcher that is no longer running
    }
  }
  return false;
}

// --switch-on: validate, then write the on-file. Returns an error string, or null when written.
export function writeSwitch(onFile, by, untilText, now = new Date()) {
  if (!by || !untilText) return '--switch-on needs a seat name and --until <ISO time>';
  const until = new Date(untilText);
  if (isNaN(until)) return `--until "${untilText}" is not a time`;
  const day = now.getDay();
  if (day === 0 || day === 6) return 'it is the weekend: the watcher does not run on weekends';
  if (until <= now) return `--until ${untilText} is already past`;
  const endOfToday = new Date(now); endOfToday.setHours(23, 59, 59, 999);
  if (until > endOfToday) return `--until ${untilText} is later than 23:59 today: the switch never runs overnight`;
  fs.writeFileSync(onFile, JSON.stringify({ by, until: untilText }) + '\n');
  return null;
}

async function main() {
  const o = defaults(parseArgs(process.argv.slice(2)));
  const switching = o.switchOn !== undefined || o.until !== undefined;
  // The pidfile FIRST (Adm Soren 12.10-4 on QCA2's Q4): a --switch-on refused because another
  // watcher is running must not touch that watcher's on-file, or it runs on to the new expiry,
  // waking the first seat, while the second seat believes nothing started.
  if (!takePidfile(o.pidfile)) {
    console.log(`another Sync Watcher is already running on this machine (pidfile ${fwd(o.pidfile)}); not starting a second.${switching ? ' Not switched on: the on-file was not touched.' : ''}`);
    process.exitCode = 2;
    return;
  }
  const startedAt = stamp();
  let state = {};
  if (o.stateFile) { try { state = JSON.parse(fs.readFileSync(o.stateFile, 'utf8')); } catch { state = {}; } }
  const save = () => { if (o.stateFile) fs.writeFileSync(o.stateFile, JSON.stringify(state, null, 2)); };
  try {
    if (switching) {
      const err = writeSwitch(o.onFile, o.switchOn, o.until, o.testNow || new Date());
      if (err) { console.log(`not switched on: ${err}. Nothing was written.`); process.exitCode = 2; return; }
      console.log(`switched on by ${o.switchOn} until ${o.until} (${fwd(o.onFile)})`);
    }
    console.log(`Sync Watcher started ${startedAt}${o.dryRun ? ' (DRY RUN: fetches, then only logs what it would merge and push)' : ''}; repos: ${o.repos.map((r) => path.basename(r)).join(', ')}; on-file ${fwd(o.onFile)}`);
    for (;;) {
      const now = new Date();
      const sw = switchState(o.onFile, o.testNow || now); // --test-now moves only the switch's clock
      if (!sw.run) { console.log(`switched off at ${stamp(now)} (${sw.why})`); return; }
      for (const repo of o.repos) {
        const name = path.basename(repo);
        state[repo] = state[repo] || {};
        let res;
        try {
          res = cycleRepo(repo, state[repo], { dryRun: o.dryRun, startedAt, testHoldMs: o.testHoldMs, holdLimitMs: o.holdLimitMs, interval: o.interval, now });
        } catch (err) {
          const msg = err.escalation ? err.message : `Unknown state: internal error in the watcher (${err && err.message}). I touched nothing.`;
          save();
          if (o.dryRun) { console.log(`${stamp()} ${name}: WOULD ESCALATE (dry run; carrying on): ${msg}`); continue; }
          console.log(`${name}: ${msg}`);
          process.exitCode = 3;
          return;
        }
        for (const n of res.notices) console.log(`${stamp()} ${name}: ${n}`);
        console.log(`${stamp()} ${name}: ${res.status}`);
      }
      save();
      if (o.once) return;
      await new Promise((r) => setTimeout(r, o.interval * 1000));
    }
  } finally {
    try { if (fs.readFileSync(o.pidfile, 'utf8').trim() === String(process.pid)) fs.unlinkSync(o.pidfile); } catch { /* gone */ }
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((err) => {
    console.log(`Sync Watcher: Unknown state: the watcher could not start or run (${err && err.message}). I touched nothing.`);
    process.exitCode = 3;
  });
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
