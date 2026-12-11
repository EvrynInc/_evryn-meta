// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// ledger.mjs: what a ledger is, and the rule a ledger change must keep. Shared by the commit-msg
// hook (scripts/sync/hooks/ledger-check.mjs) and the watcher (scripts/sync/watch.mjs), so there
// is one definition of each. Since the DCA3 fix trip (QCA2's Q3) that includes the WHOLE
// per-commit rule (checkLedgerCommit: grows-only, merges, archive plus label, no label on a
// merge): the hook runs it on the commit being made (its index), the watcher on every commit it
// is about to push (their trees).
//
// WHAT A LEDGER IS: a tracked file whose `merge` attribute is `appendonly`, as `git check-attr`
// reports it. There is deliberately no second list anywhere: .gitattributes is the one source.
//
// THE RULE (T13 grows-only, plus Phase 2 §7 F2): every old line survives, in order, except that
// at most 3 lines may be CORRECTED in place. Any number of lines may be inserted. A deleted line,
// a whole-file rewrite, or more than 3 corrections is refused. Lines are compared without their
// endings (CRLF and LF compare equal).
//
// WHAT COUNTS AS A CORRECTION (QCA1 Gate 2, B2): the new line must RESEMBLE the old one. Without
// that, a stale whole-file write that drops the other machine's newest entry (1-3 lines) and puts
// the writer's own entry in the same place looks like "3 corrections" and passes, which is the
// very loss Phase 2 §7 F3 says this check detects. A new line is a correction of an old one when
// neither is blank and EITHER it only adds text at the end of the old line (an annotation: "- b"
// -> "- b (count fixed: 4)") OR, after their common prefix and common suffix, the characters that
// differ number at most 3, or 10% of the longer line, whichever is larger (a typo, a shell-eaten
// "$1", a wrong digit). QCA1 suggested "common prefix + suffix >= half the shorter line" or an
// edit-distance ratio >= 0.5; both call "- LAPTOP entry line 1" a correction of "- DESKTOP entry
// line 1" (its own P6 shape), so neither refuses B2. Its limit, stated: two lines that differ by a
// character or two ("- [ ] task A" / "- [ ] task B") still read as a correction, as a real typo does.
//
// HOW IT IS CHECKED (QCA1 N2): no alignment table. After the shared prefix and suffix are trimmed,
// a search over "at most 3 old lines skipped" matches the remaining old lines, in order, to their
// next occurrence in the new text (a next-occurrence index, so near-linear), then pairs each
// skipped line with a resembling new line in the gap where it sat. The earlier table capped out
// near 2,000 lines and refused F2's honest case on real ledgers.
//
// SEALED-EXEC: followed 2026-08-11 — `git` is the installed Git for Windows on PATH; nothing here
// is resolved from a package registry.
import { spawnSync } from 'node:child_process';

export const MAX_CORRECTIONS = 3;

const lines = (t) => t.replace(/\r\n/g, '\n').split('\n');

// Is `a` a subsequence of `b`? Greedy matching is exact for this question.
function isSubsequence(a, b) {
  let i = 0;
  for (const l of b) { if (i < a.length && l === a[i]) i++; }
  return i === a.length;
}

// Does `newLine` read as a correction of `oldLine`? (See WHAT COUNTS AS A CORRECTION above.)
export function resembles(oldLine, newLine) {
  const a = oldLine.trim(), b = newLine.trim();
  if (!a || !b) return false;
  if (b.startsWith(a)) return true; // text added at the end of the line
  const short = Math.min(a.length, b.length);
  let p = 0;
  while (p < short && a[p] === b[p]) p++;
  let s = 0;
  while (s < short - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const changed = (a.length - p - s) + (b.length - p - s);
  return changed <= Math.max(MAX_CHANGED_CHARS, Math.floor(MAX_CHANGED_FRACTION * Math.max(a.length, b.length)));
}
export const MAX_CHANGED_CHARS = 3;
export const MAX_CHANGED_FRACTION = 0.1;

const clip = (l) => (l.length > 70 ? `${l.slice(0, 67)}...` : l);

// Returns { ok, corrections, reason }.
export function checkGrows(oldText, newText) {
  const a = lines(oldText), b = lines(newText);
  if (isSubsequence(a, b)) return { ok: true, corrections: 0, reason: 'only insertions' };
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const A = a.slice(p, a.length - s), B = b.slice(p, b.length - s);
  const n = A.length, m = B.length, K = MAX_CORRECTIONS;

  // next occurrence of each line in B, at or after j
  const pos = new Map();
  B.forEach((l, j) => { if (!pos.has(l)) pos.set(l, []); pos.get(l).push(j); });
  const nextAt = (l, j) => {
    const xs = pos.get(l); if (!xs) return -1;
    let lo = 0, hi = xs.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (xs[mid] < j) lo = mid + 1; else hi = mid; }
    return lo < xs.length ? xs[lo] : -1;
  };
  // best[k][i]: the smallest B index reachable after A[0..i) with k old lines skipped.
  // Taking the earliest match is never worse for what follows (it leaves the most of B free).
  const best = Array.from({ length: K + 1 }, () => new Int32Array(n + 1).fill(-1));
  const how = Array.from({ length: K + 1 }, () => new Int32Array(n + 1).fill(-2)); // -1 skip, else match pos; parent k below
  const from = Array.from({ length: K + 1 }, () => new Int8Array(n + 1));
  best[0][0] = 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k <= K; k++) {
      const j = best[k][i];
      if (j < 0) continue;
      const q = nextAt(A[i], j);
      if (q >= 0 && (best[k][i + 1] < 0 || q + 1 < best[k][i + 1])) { best[k][i + 1] = q + 1; how[k][i + 1] = q; from[k][i + 1] = k; }
      if (k < K && (best[k + 1][i + 1] < 0 || j < best[k + 1][i + 1])) { best[k + 1][i + 1] = j; how[k + 1][i + 1] = -1; from[k + 1][i + 1] = k; }
    }
  }
  let firstReason = null;
  for (let k = 0; k <= K; k++) {
    if (best[k][n] < 0) continue;
    // backtrack: matchAt[i] = B index A[i] matched, or -1 if A[i] was skipped
    const matchAt = new Int32Array(n);
    for (let i = n, kk = k; i > 0; i--) { matchAt[i - 1] = how[kk][i]; kk = from[kk][i]; }
    let ok = true;
    let i = 0;
    while (i < n && ok) {
      if (matchAt[i] >= 0) { i++; continue; }
      // a run of skipped old lines i..e-1, sitting in the gap of B between its matched neighbours
      let e = i; while (e < n && matchAt[e] < 0) e++;
      const lo = i > 0 ? matchAt[i - 1] + 1 : 0, hi = e < n ? matchAt[e] : m;
      let j = lo;
      for (let t = i; t < e; t++) {
        while (j < hi && !resembles(A[t], B[j])) j++;
        if (j >= hi) {
          ok = false;
          firstReason = firstReason || `old line ${p + t + 1} ("${clip(A[t])}") is gone: nothing in its place resembles it, so it counts as removed, not corrected`;
          break;
        }
        j++;
      }
      i = e;
    }
    if (ok) return { ok: true, corrections: k, reason: `${k} in-place correction(s)` };
  }
  // the file's final newline dropped by an append is a common slip; say so plainly
  if (/\n$/.test(oldText.replace(/\r\n/g, '\n')) && !/\n$/.test(newText.replace(/\r\n/g, '\n')) && checkGrows(oldText, newText + '\n').ok) {
    return { ok: false, corrections: null, reason: "the file's last line lost its newline (an append that dropped the final newline); restore it" };
  }
  return { ok: false, corrections: null, reason: firstReason || `more than ${K} old lines are removed or changed (the first difference is at old line ${p + 1})` };
}

function counts(text) {
  const m = new Map();
  for (const l of lines(text)) m.set(l, (m.get(l) || 0) + 1);
  return m;
}

// The rule for a MERGE commit's ledger. `parents` is [[name, text], ...]; `baseText` is the merge
// base's copy ('' if the file is new). Returns { ok, reason }.
//   - If exactly one parent changed the file and the result is that parent's copy, it passes: that
//     side's own commit was checked when it was made (this is how a sanctioned standup rewrite on
//     the other machine arrives). A side whose copy equals the base contributed nothing to lose.
//   - Otherwise the result must keep the ledger rule against the merge base (old lines survive,
//     at most 3 corrected in place), AND every line a parent added must still be there, as many
//     times as that parent has it. A union by the append-only driver passes; a hand resolution
//     that takes one side whole, or "corrects" the other side's new entry away, does not.
export function checkMerge(baseText, parents, nowText) {
  const changed = parents.filter(([, t]) => t !== baseText);
  if (changed.length === 1 && changed[0][1] === nowText) return { ok: true, reason: `taken whole from ${changed[0][0]}, the only side that changed it` };
  const g = checkGrows(baseText, nowText);
  if (!g.ok) return { ok: false, reason: `${g.reason} (against the merge base)` };
  const b = counts(baseText), n = counts(nowText);
  for (const [name, t] of changed) {
    for (const [l, c] of counts(t)) {
      if (c > (b.get(l) || 0) && (n.get(l) || 0) < c) {
        return { ok: false, reason: `an entry ${name} added is missing from the merge result: "${l.slice(0, 80)}"` };
      }
    }
  }
  return { ok: true, reason: 'keeps the rule against the base and every entry both sides added' };
}

// SEALED-EXEC: followed 2026-08-11 — the installed `git` on PATH.
export function runGit(cwd, args, input) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', input, maxBuffer: 256 * 1024 * 1024 });
  if (r.error) throw r.error;
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}

// ---------- the whole per-commit rule (moved here from hooks/ledger-check.mjs for QCA2's Q3) ----------
// protocol -> the ledgers it may rewrite whole, and where its archive copy must be
export const PROTOCOLS = {
  'standup-protocol': { paths: ['shared/current-state/current-state.md'], archiveDir: 'shared/current-state/archive/' },
};
const TRAILER = /^Ledger-Rewrite:\s*(.+?)\s+\(([^)]+)\)\s*$/;

// Check one commit's ledger changes: the grows-only rule, the merge rule, the archive-plus-label
// rule and Q2's no-label-on-a-merge rule, exactly as the commit-msg hook applies them. The caller
// says where "the commit" comes from, so the same code serves two readers:
//   - the hook (hooks/ledger-check.mjs): the commit being made, read from the INDEX;
//   - the watcher (commitSource below): a commit already made, read from its TREE.
// src = {
//   cwd,
//   parents: [first parent, ...other parents]   (revs; the hook passes 'HEAD' and MERGE_HEAD),
//   diffAgainst(rev) -> runGit result of `diff --name-status -z -M` from rev to the commit,
//   showNow(path) -> the commit's text of path, or null,
//   ledgersAmong(paths) -> which of paths are ledgers, by the commit's own attributes,
//   archiveHolding(dir, blobId) -> a path under dir in the commit whose blob is blobId, or null,
//   trailers() -> the message's trailers, as `git interpret-trailers --parse` prints them,
// }
// Returns { refusal: null | [lines], allowed: [{ path, protocol, proto, archived }] }.
export function checkLedgerCommit(src) {
  const { cwd } = src;
  const [first, ...otherParents] = src.parents;
  const show = (spec) => { const r = runGit(cwd, ['cat-file', 'blob', spec]); return r.status === 0 ? r.stdout : null; };
  const none = { refusal: null, allowed: [] };

  // What this commit changes. For a merge, against EVERY parent: a resolution that takes the first
  // parent's copy whole shows no change against it, yet drops whatever the other side added.
  const diffAgainst = (rev) => {
    const d = src.diffAgainst(rev);
    if (d.status !== 0) throw new Error(`git diff ${rev} failed: ${d.stderr.trim()}`);
    const f = d.stdout.split('\0').filter((x, k, arr) => !(x === '' && k === arr.length - 1));
    const out = [];
    for (let k = 0; k < f.length;) {
      const st = f[k++];
      if (st[0] === 'R' || st[0] === 'C') { out.push({ st, old: f[k++], path: f[k++] }); }
      else out.push({ st, old: f[k], path: f[k++] });
    }
    return out;
  };
  const changes = diffAgainst(first);
  for (const p of otherParents) {
    for (const c of diffAgainst(p)) {
      if (c.st[0] === 'M' && !changes.some((x) => x.path === c.path)) changes.push(c);
    }
  }
  if (!changes.length) return none;
  const candidates = [...new Set(changes.flatMap((c) => [c.old, c.path]))];
  const ledgers = new Set(src.ledgersAmong(candidates));
  if (!ledgers.size) return none;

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
    const now = src.showNow(c.path);
    if (now === null) throw new Error(`cannot read the commit's ${c.path}`);
    if (otherParents.length) {
      const parents = [[first === 'HEAD' ? 'HEAD' : first.slice(0, 8), show(`${first}:${c.old}`) ?? ''], ...otherParents.map((p) => [p.slice(0, 8), show(`${p}:${c.path}`) ?? ''])];
      const mb = runGit(cwd, ['merge-base', ...(otherParents.length > 1 ? ['--octopus'] : []), first, ...otherParents]);
      if (mb.status !== 0) throw new Error(`git merge-base failed: ${mb.stderr.trim()}`);
      const g = checkMerge(show(`${mb.stdout.trim()}:${c.path}`) ?? '', parents, now);
      if (!g.ok) violations.push({ path: c.path, reason: g.reason });
      continue;
    }
    const before = show(`${first}:${c.old}`);
    if (before === null) continue; // new in this commit
    const g = checkGrows(before, now);
    if (!g.ok) violations.push({ path: c.path, reason: g.reason });
  }

  const overrides = [];
  const bad = [];
  for (const line of src.trailers().split(/\r?\n/)) {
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
  if (bad.length) return { refusal: ['A Ledger-Rewrite trailer is wrong:', ...bad.map((b) => `- ${b}`)], allowed: [] };

  // A labelled rewrite passes only with its archive copy in the tree (the evidence, not the label).
  const allowed = [];
  const missingArchive = [];
  for (const v of violations) {
    const o = overrides.find((x) => x.path === v.path);
    if (!o) continue;
    const old = runGit(cwd, ['rev-parse', '-q', '--verify', `${first}:${v.path}`]);
    const archived = old.status === 0 ? src.archiveHolding(o.proto.archiveDir, old.stdout.trim()) : null;
    if (archived) allowed.push({ ...o, archived });
    else missingArchive.push(o);
  }
  if (missingArchive.length) {
    return { refusal: [
      'A labelled ledger rewrite has no archive copy of what it replaces:',
      ...missingArchive.map((o) => `- ${o.path}: no file under ${o.proto.archiveDir} in this commit's tree is byte-equal to the version being replaced (HEAD's). ${o.protocol} archives the old copy there before (or in the same commit as) the rebuild.`),
    ], allowed: [] };
  }
  const unexcused = violations.filter((v) => !allowed.some((o) => o.path === v.path));
  if (unexcused.length) {
    return { refusal: [
      'A ledger (a file marked merge=appendonly in .gitattributes) may only grow, with at most 3 lines corrected in place:',
      ...unexcused.map((v) => `- ${v.path}: ${v.reason}`),
      'Append your entry instead of rewriting. If the file was rewritten by accident (a stale copy written back,',
      'a whole-file Write), restore it and append:  git checkout -- <path>',
      `Only a protocol may rewrite a ledger whole, and only with its archive copy: ${Object.entries(PROTOCOLS).map(([k, p]) => `${k} for ${p.paths.join(', ')}`).join('; ')}.`,
    ], allowed: [] };
  }
  return { refusal: null, allowed };
}

// The source for checkLedgerCommit when the commit already EXISTS (the watcher, QCA2's Q3): its
// parents, its tree, its own .gitattributes (`check-attr --source`, git 2.40+), its message.
export function commitSource(cwd, commit) {
  const pr = runGit(cwd, ['rev-list', '--parents', '-n', '1', commit]);
  if (pr.status !== 0) throw new Error(`git rev-list --parents ${commit} failed: ${pr.stderr.trim()}`);
  const [, ...parents] = pr.stdout.trim().split(/\s+/);
  return {
    cwd,
    parents,
    diffAgainst: (rev) => runGit(cwd, ['diff', '--name-status', '-z', '-M', rev, commit]),
    showNow: (p) => { const r = runGit(cwd, ['cat-file', 'blob', `${commit}:${p}`]); return r.status === 0 ? r.stdout : null; },
    ledgersAmong: (paths) => ledgersAmong(cwd, paths, { source: commit }),
    archiveHolding: (dir, blobId) => {
      const r = runGit(cwd, ['ls-tree', '-r', '-z', commit, '--', dir]);
      if (r.status !== 0) throw new Error(`git ls-tree ${commit} ${dir} failed: ${r.stderr.trim()}`);
      for (const e of r.stdout.split('\0').filter(Boolean)) {
        const [meta, file] = e.split('\t');
        if (meta.split(' ')[2] === blobId && file.startsWith(dir)) return file;
      }
      return null;
    },
    trailers: () => {
      const msg = runGit(cwd, ['log', '-1', '--format=%B', commit]);
      if (msg.status !== 0) throw new Error(`git log ${commit} failed: ${msg.stderr.trim()}`);
      const tr = runGit(cwd, ['interpret-trailers', '--parse'], msg.stdout);
      if (tr.status !== 0) throw new Error(`git interpret-trailers failed: ${tr.stderr.trim()}`);
      return tr.stdout;
    },
  };
}

// Every commit in `range` (oldest first) checked by the same rule. Returns null when all pass,
// else { commit, subject, refusal } for the first that fails. A root commit (no parent) is skipped.
export function firstLedgerViolation(cwd, range) {
  const r = runGit(cwd, ['rev-list', '--reverse', range]);
  if (r.status !== 0) throw new Error(`git rev-list ${range} failed: ${r.stderr.trim()}`);
  for (const commit of r.stdout.split(/\r?\n/).filter(Boolean)) {
    const src = commitSource(cwd, commit);
    if (!src.parents.length) continue;
    const res = checkLedgerCommit(src);
    if (res.refusal) {
      const subject = runGit(cwd, ['log', '-1', '--format=%s', commit]).stdout.trim();
      return { commit, subject, refusal: res.refusal };
    }
  }
  return null;
}

// Which of `paths` are ledgers (merge=appendonly)? Reads attributes the way git does for a merge.
// cached: from the index; source: from that tree-ish (a commit already made).
export function ledgersAmong(cwd, paths, { cached = false, source = null } = {}) {
  if (!paths.length) return [];
  const args = ['check-attr', '-z', '--stdin', ...(cached ? ['--cached'] : []), ...(source ? ['--source', source] : []), 'merge'];
  const r = runGit(cwd, args, paths.join('\0') + '\0');
  if (r.status !== 0) throw new Error(`git check-attr failed: ${r.stderr.trim()}`);
  const f = r.stdout.split('\0');
  const out = [];
  for (let k = 0; k + 2 < f.length; k += 3) if (f[k + 2] === 'appendonly') out.push(f[k]);
  return out;
}

// Every tracked ledger in the repository at `cwd`.
export function allLedgers(cwd) {
  const r = runGit(cwd, ['ls-files', '-z']);
  if (r.status !== 0) throw new Error(`git ls-files failed: ${r.stderr.trim()}`);
  return ledgersAmong(cwd, r.stdout.split('\0').filter(Boolean));
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
