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
// at most 3 lines may be replaced IN PLACE (one line for one line, at the same position). Any
// number of lines may be inserted. A deleted line, a whole-file rewrite, or a change of more than
// 3 lines is refused. Lines are compared without their endings (CRLF and LF compare equal).
//
// SEALED-EXEC: followed 2026-08-11 — `git` is the installed Git for Windows on PATH; nothing here
// is resolved from a package registry.
import { spawnSync } from 'node:child_process';

export const MAX_CORRECTIONS = 3;
// The alignment table is (old middle) x (new middle) cells; past this the change is far larger
// than 3 in-place corrections could explain, so it is refused rather than aligned.
const MAX_CELLS = 4_000_000;

const lines = (t) => t.replace(/\r\n/g, '\n').split('\n');

// Is `a` a subsequence of `b`? Greedy matching is exact for this question.
function isSubsequence(a, b) {
  let i = 0;
  for (const l of b) { if (i < a.length && l === a[i]) i++; }
  return i === a.length;
}

// Returns { ok, corrections, reason }.
export function checkGrows(oldText, newText) {
  const a = lines(oldText), b = lines(newText);
  if (isSubsequence(a, b)) return { ok: true, corrections: 0, reason: 'only insertions' };
  // Trim the common prefix and suffix, then align the middle by longest common subsequence.
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const A = a.slice(p, a.length - s), B = b.slice(p, b.length - s);
  const n = A.length, m = B.length;
  if ((n + 1) * (m + 1) > MAX_CELLS) {
    return { ok: false, corrections: null, reason: `too much changed to be ${MAX_CORRECTIONS} in-place corrections (${n} old lines against ${m} new lines differ)` };
  }
  const W = m + 1;
  const L = new Uint32Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i * W + j] = A[i] === B[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    }
  }
  // Walk the alignment into hunks: each hunk is a run of deleted old lines and inserted new lines
  // between two matched lines. A hunk with more deletions than insertions deletes a line.
  let i = 0, j = 0, dels = 0, ins = 0, corrections = 0;
  const closeHunk = () => {
    if (dels > ins) return `a line was deleted near old line ${p + i - dels + 1}`;
    corrections += dels; dels = 0; ins = 0; return null;
  };
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) {
      const bad = closeHunk(); if (bad) return { ok: false, corrections, reason: bad };
      i++; j++;
    } else if (j < m && (i === n || L[i * W + j + 1] >= L[(i + 1) * W + j])) { ins++; j++; }
    else { dels++; i++; }
  }
  const bad = closeHunk(); if (bad) return { ok: false, corrections, reason: bad };
  if (corrections > MAX_CORRECTIONS) {
    return { ok: false, corrections, reason: `${corrections} lines changed in place (at most ${MAX_CORRECTIONS} are allowed)` };
  }
  return { ok: true, corrections, reason: `${corrections} in-place correction(s)` };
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
