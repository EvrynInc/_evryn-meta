#!/usr/bin/env node
// Unit tests for the ledger rule (scripts/sync/lib/ledger.mjs): T13 grows-only, T15 / F2's
// up-to-3 in-place corrections, and the merge rule. Pure functions; no git, no scratch needed,
// but it still requires SYNC_SCRATCH so every test in this folder is run the same way.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/ledger.test.mjs
import { scratchRoot, recorder, CANARY } from './helpers.mjs';
import { checkGrows, checkMerge, resembles } from '../lib/ledger.mjs';

scratchRoot();
const R = recorder('ledger.test.mjs: the ledger rule');
const doc = (...xs) => xs.map((x) => `${x}\n`).join('');
const C = CANARY;

// T13 (proven t12-13.sh's cases)
const old13 = doc('# L', C);
R.t('T13 an append passes', checkGrows(old13, doc('# L', '- appended', C)).ok);
// The proven T13-control rewrote a 2-line file ("# L" -> "# rebuilt"). At Gate 1 that passed as one
// F2 correction; since B2 a correction must resemble the line it replaces, so it is refused again.
R.t('T13-control (proven shape) the 2-line "# L" -> "# rebuilt" is refused: "# rebuilt" is not a correction of "# L"', !checkGrows(old13, doc('# rebuilt', C)).ok);
R.t('T13-control a rewrite (lines lost) is refused', !checkGrows(doc('# L', '- a', '- b', C), doc('# rebuilt', C)).ok);
R.t('T13-control2 a half-written file is refused', !checkGrows(doc('# L', '- a', '- b', C), '# L\n- a').ok);

// T15 (proven t14-15.sh's cases)
const base15 = doc('# Log', '- a $1,012', '- b', '- c', C);
R.t('T15 a one-line in-place correction is allowed', checkGrows(base15, doc('# Log', '- a ,012', '- b', '- c', C)).ok);
R.t('T15 a correction plus an append is allowed', checkGrows(base15, doc('# Log', '- a $1,012', '- b (count fixed: 4)', '- c', '- d appended', C)).ok);
R.t('T15-control a rewrite is refused', !checkGrows(base15, doc('# Log (rebuilt)', '- summary', C)).ok);
R.t('T15-control a deleted entry is refused', !checkGrows(base15, doc('# Log', '- a $1,012', '- c', C)).ok);

// F2's limit, both sides of it
R.t('F2 exactly 3 in-place corrections pass', checkGrows(base15, doc('# Log', '- a $1,013', '- b X', '- c X', C)).ok);
const four = checkGrows(base15, doc('# Log X', '- a $1,013', '- b X', '- c X', C));
R.t('F2 4 in-place corrections are refused, and say so', !four.ok && /more than 3 old lines are removed or changed/.test(four.reason), four.reason);
R.t('F2 2 in-place corrections pass (pins the limit from below too)', checkGrows(base15, doc('# Log', '- a $1,013', '- b X', '- c', C)).ok);
R.t('B2 QCA1\'s own P6 line shape: "- DESKTOP entry line 1" is not a correction of "- LAPTOP entry line 1"', !resembles('- LAPTOP entry line 1', '- DESKTOP entry line 1'));
R.t('B2 a correction may change 3 characters, or 10% of a long line, and no more', resembles('- paid $1,012 to the vendor', '- paid $1,013 to the vendor') && resembles('- 2026-12-09T14:30 · ACCS1 · merged 4 commits into the lane branch and pushed them', '- 2026-12-10T14:30 · ACCS1 · merged 4 commits into the lane branch and pushed them') && !resembles('- 2026-12-09', '- 2026-12-10') && !resembles('- paid $1,012 to the vendor', '- paid $9,999 to the vendor'));

// Q7 (QCA2): B2's 10% bound pinned from ABOVE. Two 95-character entries that differ only in a
// 7-character commit id: 14 characters differ by the rule's own count (7 removed + 7 added), 14.7%
// of the line. The bound is max(3, 9) = 9, so this is a different entry, not a correction. At a
// 30% bound (28) it would pass as a correction.
{
  const a = '- 2026-12-10T14:30 · ACCS1 · merged commit 9f3e2a1 into the lane branch and pushed it to GitHub';
  const b = '- 2026-12-10T14:30 · ACCS1 · merged commit 4b8c07d into the lane branch and pushed it to GitHub';
  R.t('Q7 a long entry overwritten by one differing in ~15% of its characters (another commit id) does not resemble it', !resembles(a, b));
  const g = checkGrows(doc('# Log', '- 2026-12-10T09:00 opening entry', a, C), doc('# Log', '- 2026-12-10T09:00 opening entry', b, C));
  R.t('Q7 ...and the ledger rule refuses that overwrite as a removed entry', !g.ok && /nothing in its place resembles it/.test(g.reason), g.reason);
}

// B2 (QCA1 Gate 2): a stale whole-file write that drops the other machine's newest entries and puts
// the writer's own in the same place is NOT a correction, whatever the counts.
const entry = (who, n) => `- 2026-12-10T14:${10 + n} ${who}: ${who === 'laptop' ? 'merged the watcher fix and pushed it' : 'wrote the session-death probe doc'} (${n})`;
const ledgerWith = (...xs) => doc('# Check-in log', '', '- 2026-12-10T09:00 opening entry', ...xs, '', C);
for (const [lost, mine] of [[1, 1], [2, 2], [3, 3], [1, 2]]) {
  const merged = ledgerWith(...Array.from({ length: lost }, (_, k) => entry('laptop', k)));
  const stale = ledgerWith(...Array.from({ length: mine }, (_, k) => entry('desktop', k)));
  const g = checkGrows(merged, stale);
  R.t(`B2 shape ${lost}/${mine}: ${lost} incoming entr${lost > 1 ? 'ies' : 'y'} overwritten by ${mine} of the writer's is refused`, !g.ok && /nothing in its place resembles it/.test(g.reason), g.reason);
}
R.t('B2 control: 2/1 (a plain deletion) is refused', !checkGrows(ledgerWith(entry('laptop', 0), entry('laptop', 1)), ledgerWith(entry('desktop', 0))).ok);
R.t('B2 the real typo fixes still pass: "- a $1,012" -> "- a ,012" and "- b" -> "- b (count fixed: 4)"',
  checkGrows(base15, doc('# Log', '- a ,012', '- b (count fixed: 4)', '- c', C)).ok);
R.t('B2 a blank line replaced by text is not a correction (it is a deletion of the blank)', !checkGrows(doc('a', '', 'b', C), doc('a', 'x', 'b', C)).ok);
R.t('B2 resembles(): a long entry overwritten by a different entry with the same timestamp prefix does not resemble it',
  !resembles('- 2026-12-10T14:30 laptop: merged the watcher fix and pushed it', '- 2026-12-10T14:31 desktop: wrote the probe'));

// N2 (QCA1 Gate 2): real size. The 2026.12.02 check-in log is 2,089 lines; current-state 1,928.
{
  const big = Array.from({ length: 2100 }, (_, k) => `- 2026-12-02T${String(9 + (k % 9)).padStart(2, '0')}:${String(k % 60).padStart(2, '0')} entry number ${k}: some text about the work done`);
  const oldText = doc('# Big log', ...big, C);
  const fixed = big.slice(); fixed[3] = fixed[3].replace('entry number 3', 'entry number 3a');
  let t0 = Date.now();
  const g1 = checkGrows(oldText, doc('# Big log', ...fixed, '- the new entry', C));
  const ms1 = Date.now() - t0;
  R.t(`N2 a 2,100-line ledger with one correction near the top plus an append passes (${ms1} ms)`, g1.ok && ms1 < 2000, g1.reason);
  t0 = Date.now();
  const g2 = checkGrows(oldText, doc('# Big log (rebuilt)', '- summary', C));
  const ms2 = Date.now() - t0;
  R.t(`N2 a whole-file rewrite of it is refused quickly (${ms2} ms)`, !g2.ok && ms2 < 2000, g2.reason);
  const spread = big.slice(); spread[100] += ' (fixed)'; spread[1000] += ' (fixed)'; spread[2000] += ' (fixed)';
  R.t('N2 three corrections spread across 2,100 lines plus appends at top and bottom pass', checkGrows(oldText, doc('top note', '# Big log', ...spread, '- new', C)).ok);
}

// C5: an append that drops the final newline is refused with a message that says so
{
  const g = checkGrows(doc('# L', '- a', C), `# L\n- a\n- b\n${C}`);
  R.t('C5 an append that drops the final newline is refused, and the reason names the newline', !g.ok && /lost its newline/.test(g.reason), g.reason);
}
R.t('F2 corrections spread apart, 3 in all, pass', checkGrows(doc('a', 'b', 'c', 'd', 'e', 'f', C), doc('a1', 'b', 'c1', 'd', 'e1', 'f', '- new', C)).ok);
R.t('F2 a line replaced by two (correction plus insertion) passes', checkGrows(base15, doc('# Log', '- a $1,013', '- a note', '- b', '- c', C)).ok);
R.t('F2 two lines replaced by one (a deletion) is refused', !checkGrows(base15, doc('# Log', '- a and b', '- c', C)).ok);
R.t('line endings: a CRLF copy of the same text passes (endings are not content)', checkGrows(base15, base15.replace(/\n/g, '\r\n')).ok);
R.t('an insertion at the top AND the bottom passes', checkGrows(base15, doc('top note', '# Log', '- a $1,012', '- b', '- c', '- end', C)).ok);
R.t('the canary removed is refused', !checkGrows(base15, doc('# Log', '- a $1,012', '- b', '- c')).ok);

// merge rule
const mb = doc('# L', '- e1', C);
const ours = doc('# L', '- e1', '- ours', C), theirs = doc('# L', '- e1', '- theirs', C);
const union = doc('# L', '- e1', '- ours', '- theirs', C);
R.t('merge: a union of both sides\' appends passes', checkMerge(mb, [['HEAD', ours], ['M', theirs]], union).ok);
const takeOurs = checkMerge(mb, [['HEAD', ours], ['M', theirs]], ours);
R.t('merge: taking ours whole (dropping theirs) is refused and names the entry', !takeOurs.ok && /"- theirs"/.test(takeOurs.reason), takeOurs.reason);
R.t('merge: "correcting" theirs\' entry into ours is refused', !checkMerge(mb, [['HEAD', ours], ['M', theirs]], doc('# L', '- e1', '- ours', C)).ok);
const rewrite = doc('# rebuilt', C);
R.t('merge: the other side\'s rewrite, with ours unchanged, passes (taken whole)', checkMerge(mb, [['HEAD', mb], ['M', rewrite]], rewrite).ok);
R.t('merge: a rewrite on one side and an append on the other, resolved as the rewrite, is refused', !checkMerge(mb, [['HEAD', ours], ['M', rewrite]], rewrite).ok);
R.t('merge: a new file on both sides (no base) unioned passes', checkMerge('', [['HEAD', doc('a', C)], ['M', doc('b', C)]], doc('a', 'b', C)).ok);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
