// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// ledger.mjs: what a ledger is, and the rule a ledger change must keep. Shared by the commit-msg
// hook (scripts/sync/hooks/ledger-check.mjs) and the watcher (scripts/sync/watch.mjs), so there
// is one definition of each.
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

// Which of `paths` are ledgers (merge=appendonly)? Reads attributes the way git does for a merge.
export function ledgersAmong(cwd, paths, { cached = false } = {}) {
  if (!paths.length) return [];
  const args = ['check-attr', '-z', '--stdin', ...(cached ? ['--cached'] : []), 'merge'];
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
