#!/usr/bin/env node
// Unit tests for the ledger rule (scripts/sync/lib/ledger.mjs): T13 grows-only, T15 / F2's
// up-to-3 in-place corrections, and the merge rule. Pure functions; no git, no scratch needed,
// but it still requires SYNC_SCRATCH so every test in this folder is run the same way.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/ledger.test.mjs
import { scratchRoot, recorder, CANARY } from './helpers.mjs';
import { checkGrows, checkMerge } from '../lib/ledger.mjs';

scratchRoot();
const R = recorder('ledger.test.mjs: the ledger rule');
const doc = (...xs) => xs.map((x) => `${x}\n`).join('');
const C = CANARY;

// T13 (proven t12-13.sh's cases)
const old13 = doc('# L', C);
R.t('T13 an append passes', checkGrows(old13, doc('# L', '- appended', C)).ok);
// Note: the proven T13-control rewrote a 2-line file ("# L" -> "# rebuilt"), which under F2 is ONE
// in-place correction and passes. F2 supersedes plain grows-only, so the control uses a ledger with
// entries, where a rewrite loses lines.
R.t('T13 (with F2) the proven 2-line "rewrite" is one in-place correction and passes', checkGrows(old13, doc('# rebuilt', C)).ok);
R.t('T13-control a rewrite (lines lost) is refused', !checkGrows(doc('# L', '- a', '- b', C), doc('# rebuilt', C)).ok);
R.t('T13-control2 a half-written file is refused', !checkGrows(doc('# L', '- a', '- b', C), '# L\n- a').ok);

// T15 (proven t14-15.sh's cases)
const base15 = doc('# Log', '- a $1,012', '- b', '- c', C);
R.t('T15 a one-line in-place correction is allowed', checkGrows(base15, doc('# Log', '- a ,012', '- b', '- c', C)).ok);
R.t('T15 a correction plus an append is allowed', checkGrows(base15, doc('# Log', '- a $1,012', '- b (count fixed: 4)', '- c', '- d appended', C)).ok);
R.t('T15-control a rewrite is refused', !checkGrows(base15, doc('# Log (rebuilt)', '- summary', C)).ok);
R.t('T15-control a deleted entry is refused', !checkGrows(base15, doc('# Log', '- a $1,012', '- c', C)).ok);

// F2's limit, both sides of it
R.t('F2 exactly 3 in-place corrections pass', checkGrows(base15, doc('# Log', '- a X', '- b X', '- c X', C)).ok);
const four = checkGrows(base15, doc('# Log X', '- a X', '- b X', '- c X', C));
R.t('F2 4 in-place corrections are refused, and say so', !four.ok && /4 lines changed in place/.test(four.reason), four.reason);
R.t('F2 corrections spread apart, 3 in all, pass', checkGrows(doc('a', 'b', 'c', 'd', 'e', 'f', C), doc('a1', 'b', 'c1', 'd', 'e1', 'f', '- new', C)).ok);
R.t('F2 a line replaced by two (correction plus insertion) passes', checkGrows(base15, doc('# Log', '- a fixed', '- a note', '- b', '- c', C)).ok);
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
