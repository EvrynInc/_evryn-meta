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
// THE STANDUP REWRITE (the Admiral's ruling (c), as amended, 2026-12-10). A whole-file rewrite of
// a ledger passes only for a path some protocol below is allowed to rewrite, and only when BOTH:
//   1. EVIDENCE IN THE TREE: the commit's resulting tree holds a file under that protocol's
//      archive folder that is byte-equal to the blob being replaced (HEAD's version of the path,
//      not any older one), whether this commit or an earlier one added it; and
//   2. THE LABEL: the message carries the trailer  Ledger-Rewrite: <exact path> (<protocol>).
// The trailer alone is something anyone can type, so it is never sufficient; the archive copy is
// what makes "nothing was lost" a fact in the commit. Every other ledger refuses whole rewrites.
// The refusal message deliberately prints no ready-to-paste trailer (QCA1 Gate 2, B3).
// A MERGE commit may not carry the label at all (Adm Soren 12.10-4 on QCA2's Q2): a standup
// rebuild is never a merge, and the archive rule compares with HEAD's copy only.
// There is no environment variable, config key or file that turns this check off.
//
// WHERE THE RULE LIVES: checkLedgerCommit in scripts/sync/lib/ledger.mjs, which the watcher also
// runs on every commit it is about to push (QCA2's Q3). This file is the HOOK's adapter: it reads
// the commit being made from its own INDEX (GIT_INDEX_FILE is inherited), its parents from HEAD
// and MERGE_HEAD, and its trailers from the message file.
//
// ATTRIBUTES are read from the COMMIT'S OWN INDEX (`check-attr --cached`), so an uncommitted
// edit to .gitattributes cannot quietly switch the check off (QCA1 Gate 2, N1).
//
// FAIL-SAFE: any internal error refuses the commit with the error and the bypass named. This
// script's own refusals exit 3; the commit-msg wrapper adds the bypass line for any other
// non-zero exit (a crash before this file could even run its catch).
import fs from 'node:fs';
import { checkLedgerCommit, ledgersAmong, runGit } from '../lib/ledger.mjs';

const BYPASS = 'If you have looked at this and the commit is right: git commit --no-verify';

function refuse(lines) {
  process.stderr.write(['sync commit-msg: REFUSED.', ...lines.map((l) => `  ${l}`), `  ${BYPASS}`, ''].join('\n'));
  process.exit(3);
}

// Is there a file under `dir` in the commit's own index whose blob is `blobId`?
function archiveHolding(dir, blobId) {
  const r = runGit('.', ['ls-files', '-s', '-z', '--', dir]);
  if (r.status !== 0) throw new Error(`git ls-files ${dir} failed: ${r.stderr.trim()}`);
  for (const e of r.stdout.split('\0').filter(Boolean)) {
    const [meta, file] = e.split('\t');
    if (meta.split(' ')[1] === blobId && file.startsWith(dir)) return file;
  }
  return null;
}

function main() {
  const msgFile = process.argv[2];
  if (!msgFile) throw new Error('no commit message file argument');
  if (runGit('.', ['rev-parse', '-q', '--verify', 'HEAD']).status !== 0) return; // first commit: nothing to compare
  const gitDir = runGit('.', ['rev-parse', '--git-dir']).stdout.trim();
  const mergeHeadFile = `${gitDir}/MERGE_HEAD`;
  const otherParents = fs.existsSync(mergeHeadFile)
    ? fs.readFileSync(mergeHeadFile, 'utf8').split(/\r?\n/).filter(Boolean) : [];

  const res = checkLedgerCommit({
    cwd: '.',
    parents: ['HEAD', ...otherParents],
    // What this commit changes, from the commit's own index, against one parent.
    diffAgainst: (rev) => runGit('.', ['diff', '--cached', '--name-status', '-z', '-M', rev]),
    showNow: (p) => { const r = runGit('.', ['cat-file', 'blob', `:${p}`]); return r.status === 0 ? r.stdout : null; },
    ledgersAmong: (paths) => ledgersAmong('.', paths, { cached: true }),
    archiveHolding,
    trailers: () => {
      // Trailers: parse them the way git does.
      const tr = runGit('.', ['interpret-trailers', '--parse', msgFile]);
      if (tr.status !== 0) throw new Error(`git interpret-trailers failed: ${tr.stderr.trim()}`);
      return tr.stdout;
    },
  });
  if (res.refusal) refuse(res.refusal);
  for (const o of res.allowed) {
    process.stderr.write(`sync commit-msg: ${o.protocol} rewrite of ${o.path} allowed: its archive copy is ${o.archived}; the trailer is the record (git log --grep=Ledger-Rewrite).\n`);
  }
}

try {
  main();
} catch (err) {
  refuse([`INTERNAL ERROR in the ledger check: ${err && err.message}`, 'The check could not run, so the commit is refused rather than passed unchecked.']);
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
