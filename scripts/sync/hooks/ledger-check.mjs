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
// ATTRIBUTES are read from the COMMIT'S OWN INDEX (`check-attr --cached`), so an uncommitted
// edit to .gitattributes cannot quietly switch the check off (QCA1 Gate 2, N1).
//
// FAIL-SAFE: any internal error refuses the commit with the error and the bypass named. This
// script's own refusals exit 3; the commit-msg wrapper adds the bypass line for any other
// non-zero exit (a crash before this file could even run its catch).
import fs from 'node:fs';
import { checkGrows, checkMerge, ledgersAmong, runGit } from '../lib/ledger.mjs';

// protocol -> the ledgers it may rewrite whole, and where its archive copy must be
export const PROTOCOLS = {
  'standup-protocol': { paths: ['shared/current-state/current-state.md'], archiveDir: 'shared/current-state/archive/' },
};
const TRAILER = /^Ledger-Rewrite:\s*(.+?)\s+\(([^)]+)\)\s*$/;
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
  const ledgers = new Set(ledgersAmong('.', candidates, { cached: true }));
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
    // Q2 (Adm Soren 12.10-4): no label on a merge commit, ever. The archive rule compares with
    // ONE copy (HEAD's), so on a merge a labelled resolution could drop the other side's entries
    // with an archive of ours only. A standup rebuild is never a merge, so this is a structural
    // refusal rather than a per-parent check. The watcher's own merges carry no label.
    if (otherParents.length) { bad.push(`a merge commit may not carry a Ledger-Rewrite label ("${line}"): a standup rebuild is never a merge. Conclude the merge without it, then make the rebuild as its own commit`); continue; }
    const m = line.match(TRAILER);
    if (!m) { bad.push(`malformed trailer "${line}" (the form is: Ledger-Rewrite: <path> (<protocol>))`); continue; }
    const [, path, protocol] = m;
    const proto = PROTOCOLS[protocol];
    if (!proto) { bad.push(`"${protocol}" is not a protocol that may rewrite a ledger`); continue; }
    if (!proto.paths.includes(path)) { bad.push(`${protocol} may not rewrite ${path} (it rewrites only ${proto.paths.join(', ')})`); continue; }
    // The path must be a ledger this commit changes. A label on a change that turns out to keep
    // the rule anyway (a quiet-day standup that altered 2 lines) is allowed: refusing it would trap
    // the seat, and it grants nothing the change needed.
    if (!changedLedgers.has(path)) { bad.push(`the trailer names ${path}, which is not a ledger this commit changes`); continue; }
    overrides.push({ path, protocol, proto });
  }
  if (bad.length) refuse(['A Ledger-Rewrite trailer is wrong:', ...bad.map((b) => `- ${b}`)]);

  // A labelled rewrite passes only with its archive copy in the tree (the evidence, not the label).
  const allowed = [];
  const missingArchive = [];
  for (const v of violations) {
    const o = overrides.find((x) => x.path === v.path);
    if (!o) continue;
    const old = runGit('.', ['rev-parse', '-q', '--verify', `HEAD:${v.path}`]);
    const archived = old.status === 0 ? archiveHolding(o.proto.archiveDir, old.stdout.trim()) : null;
    if (archived) allowed.push({ ...o, archived });
    else missingArchive.push(o);
  }
  if (missingArchive.length) {
    refuse([
      'A labelled ledger rewrite has no archive copy of what it replaces:',
      ...missingArchive.map((o) => `- ${o.path}: no file under ${o.proto.archiveDir} in this commit's tree is byte-equal to the version being replaced (HEAD's). ${o.protocol} archives the old copy there before (or in the same commit as) the rebuild.`),
    ]);
  }
  const unexcused = violations.filter((v) => !allowed.some((o) => o.path === v.path));
  if (unexcused.length) {
    refuse([
      'A ledger (a file marked merge=appendonly in .gitattributes) may only grow, with at most 3 lines corrected in place:',
      ...unexcused.map((v) => `- ${v.path}: ${v.reason}`),
      'Append your entry instead of rewriting. If the file was rewritten by accident (a stale copy written back,',
      'a whole-file Write), restore it and append:  git checkout -- <path>',
      `Only a protocol may rewrite a ledger whole, and only with its archive copy: ${Object.entries(PROTOCOLS).map(([k, p]) => `${k} for ${p.paths.join(', ')}`).join('; ')}.`,
    ]);
  }
  for (const o of allowed) {
    process.stderr.write(`sync commit-msg: ${o.protocol} rewrite of ${o.path} allowed: its archive copy is ${o.archived}; the trailer is the record (git log --grep=Ledger-Rewrite).\n`);
  }
}

try {
  main();
} catch (err) {
  refuse([`INTERNAL ERROR in the ledger check: ${err && err.message}`, 'The check could not run, so the commit is refused rather than passed unchecked.']);
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
