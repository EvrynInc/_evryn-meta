#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// ledger-check.mjs: the "a ledger only grows" check, run by the commit-msg hook.
//   called as:  node ledger-check.mjs <commit message file>      (from .githooks/commit-msg)
//
// WHY commit-msg AND NOT pre-commit: the one sanctioned whole-file rewrite (a standup rebuilding
// the team current-state.md) is allowed by a trailer IN THE COMMIT MESSAGE, and pre-commit runs
// before the message exists. commit-msg receives the message and still sees the commit's index
// (git exports GIT_INDEX_FILE to it; probed on git 2.52.0.windows.1).
//
// WHAT IT CHECKS: every ledger (merge=appendonly; see scripts/sync/lib/ledger.mjs) that this
// commit changes must keep the ledger rule: old lines survive in order, at most 3 replaced in
// place (Phase 2 §7 F2), any number inserted. A deleted ledger is refused; a pure rename (100%
// similar) is allowed. A new ledger is allowed.
//
// MERGE COMMITS (MERGE_HEAD present; `git merge` runs commit-msg, the watcher's merges included):
// see checkMerge in scripts/sync/lib/ledger.mjs. In short: a result taken whole from the only
// side that changed the ledger passes (how a standup rewrite made on the other machine arrives);
// otherwise the result must keep the rule against the merge base and keep every entry either
// side added. A union by the append-only driver passes; a hand resolution that drops the other
// side's entries does not.
//
// THE STANDUP OVERRIDE: a commit that rewrites a ledger passes only if its message carries, for
// each rewritten ledger, the trailer
//     Ledger-Rewrite: <exact path> (<protocol>)
// with <protocol> on the fixed allow-list below. The trailer is the permanent record
// (`git log --grep=Ledger-Rewrite`), and the hook prints one line naming each override it allows.
// A trailer naming an unknown protocol, or a path that is not a ledger this commit changes,
// refuses the commit. There is no environment variable, config key or file that turns this check off.
//
// FAIL-SAFE: any internal error refuses the commit with the error and the bypass named.
import fs from 'node:fs';
import { checkGrows, checkMerge, ledgersAmong, runGit } from '../lib/ledger.mjs';

const ALLOWED_PROTOCOLS = ['standup-protocol'];
const TRAILER = /^Ledger-Rewrite:\s*(.+?)\s+\(([^)]+)\)\s*$/;
const BYPASS = 'If you have looked at this and the commit is right: git commit --no-verify';

function refuse(lines) {
  process.stderr.write(['sync commit-msg: REFUSED.', ...lines.map((l) => `  ${l}`), `  ${BYPASS}`, ''].join('\n'));
  process.exit(1);
}

function show(spec) {
  const r = runGit('.', ['cat-file', 'blob', spec]);
  return r.status === 0 ? r.stdout : null;
}

function main() {
  const msgFile = process.argv[2];
  if (!msgFile) throw new Error('no commit message file argument');
  if (runGit('.', ['rev-parse', '-q', '--verify', 'HEAD']).status !== 0) return; // first commit: nothing to compare
  const gitDir = runGit('.', ['rev-parse', '--git-dir']).stdout.trim();
  const mergeHeadFile = `${gitDir}/MERGE_HEAD`;
  const otherParents = fs.existsSync(mergeHeadFile)
    ? fs.readFileSync(mergeHeadFile, 'utf8').split(/\r?\n/).filter(Boolean) : [];

  // What this commit changes, from the commit's own index (GIT_INDEX_FILE is inherited). For a
  // merge, against EVERY parent: a resolution that takes HEAD's copy whole shows no change
  // against HEAD, yet drops whatever the other side added.
  const diffAgainst = (rev) => {
    const d = runGit('.', ['diff', '--cached', '--name-status', '-z', '-M', rev]);
    if (d.status !== 0) throw new Error(`git diff --cached ${rev} failed: ${d.stderr.trim()}`);
    const f = d.stdout.split('\0').filter((x, k, arr) => !(x === '' && k === arr.length - 1));
    const out = [];
    for (let k = 0; k < f.length;) {
      const st = f[k++];
      if (st[0] === 'R' || st[0] === 'C') { out.push({ st, old: f[k++], path: f[k++] }); }
      else out.push({ st, old: f[k], path: f[k++] });
    }
    return out;
  };
  const changes = diffAgainst('HEAD');
  for (const p of otherParents) {
    for (const c of diffAgainst(p)) {
      if (c.st[0] === 'M' && !changes.some((x) => x.path === c.path)) changes.push(c);
    }
  }
  if (!changes.length) return;
  const candidates = [...new Set(changes.flatMap((c) => [c.old, c.path]))];
  const ledgers = new Set(ledgersAmong('.', candidates));
  if (!ledgers.size) return;

  const violations = []; // { path, reason }
  const changedLedgers = new Set();
  for (const c of changes) {
    if (ledgers.has(c.old) || ledgers.has(c.path)) { changedLedgers.add(c.path); changedLedgers.add(c.old); }
  }
  for (const c of changes) {
    const isLedger = ledgers.has(c.old) || ledgers.has(c.path);
    if (!isLedger) continue;
    const kind = c.st[0];
    if (kind === 'A' || kind === 'C') continue;
    if (kind === 'D') { violations.push({ path: c.old, reason: 'the ledger is deleted' }); continue; }
    if (kind === 'R' && c.st === 'R100') continue;
    const now = show(`:${c.path}`);
    if (now === null) throw new Error(`cannot read the staged ${c.path}`);
    if (otherParents.length) {
      const parents = [['HEAD', show(`HEAD:${c.old}`) ?? ''], ...otherParents.map((p) => [p.slice(0, 8), show(`${p}:${c.path}`) ?? ''])];
      const mb = runGit('.', ['merge-base', ...(otherParents.length > 1 ? ['--octopus'] : []), 'HEAD', ...otherParents]);
      if (mb.status !== 0) throw new Error(`git merge-base failed: ${mb.stderr.trim()}`);
      const g = checkMerge(show(`${mb.stdout.trim()}:${c.path}`) ?? '', parents, now);
      if (!g.ok) violations.push({ path: c.path, reason: g.reason });
      continue;
    }
    const before = show(`HEAD:${c.old}`);
    if (before === null) continue; // new in this commit
    const g = checkGrows(before, now);
    if (!g.ok) violations.push({ path: c.path, reason: g.reason });
  }

  // Trailers: parse them the way git does.
  const tr = runGit('.', ['interpret-trailers', '--parse', msgFile]);
  if (tr.status !== 0) throw new Error(`git interpret-trailers failed: ${tr.stderr.trim()}`);
  const overrides = [];
  const bad = [];
  for (const line of tr.stdout.split(/\r?\n/)) {
    if (!/^Ledger-Rewrite:/i.test(line)) continue;
    const m = line.match(TRAILER);
    if (!m) { bad.push(`malformed trailer "${line}" (the form is: Ledger-Rewrite: <path> (<protocol>))`); continue; }
    const [, path, protocol] = m;
    if (!ALLOWED_PROTOCOLS.includes(protocol)) { bad.push(`"${protocol}" is not an allowed protocol (allowed: ${ALLOWED_PROTOCOLS.join(', ')})`); continue; }
    // The path must be a ledger this commit changes. A trailer on a change that turns out to keep
    // the rule anyway (a quiet-day standup that altered 2 lines) is allowed: it records a
    // sanctioned rewrite that happened to be small, and refusing it would trap the seat.
    if (!changedLedgers.has(path)) { bad.push(`the trailer names ${path}, which is not a ledger this commit changes`); continue; }
    overrides.push({ path, protocol });
  }
  if (bad.length) refuse(['A Ledger-Rewrite trailer is wrong:', ...bad.map((b) => `- ${b}`)]);

  const unexcused = violations.filter((v) => !overrides.some((o) => o.path === v.path));
  if (unexcused.length) {
    refuse([
      'A ledger (a file marked merge=appendonly in .gitattributes) may only grow, with at most 3 lines corrected in place:',
      ...unexcused.map((v) => `- ${v.path}: ${v.reason}`),
      'Append instead of rewriting. If a protocol sanctions this rewrite, name it in the message:',
      ...unexcused.map((v) => `    Ledger-Rewrite: ${v.path} (standup-protocol)`),
    ]);
  }
  for (const o of overrides) {
    process.stderr.write(`sync commit-msg: Ledger-Rewrite override allowed for ${o.path} (${o.protocol}); the trailer is the record (git log --grep=Ledger-Rewrite).\n`);
  }
}

try {
  main();
} catch (err) {
  refuse([`INTERNAL ERROR in the ledger check: ${err && err.message}`, 'The check could not run, so the commit is refused rather than passed unchecked.']);
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
