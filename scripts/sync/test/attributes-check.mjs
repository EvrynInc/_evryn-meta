#!/usr/bin/env node
// Checks the drafted ledger list (scripts/sync/draft/evryn-team-workspace.gitattributes.draft)
// against the REAL evryn-team-workspace's tracked files, without touching that repo:
//   1. `git ls-files` in the real repo (read-only);
//   2. a scratch repo holding ONLY the draft as its root .gitattributes;
//   3. `git check-attr merge --stdin` there, fed the real file list (check-attr needs no files).
// Reports how many files each pattern matches, lists them, and whether any matched file falls
// outside the Admiral's list.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/attributes-check.mjs [<path to evryn-team-workspace>]
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, gitOk, git, recorder, SYNC_DIR, SCRIPTS_DIR } from './helpers.mjs';

const R = recorder('attributes-check.mjs: the drafted ledger list against the real evryn-team-workspace');
const real = process.argv[2] || path.resolve(SCRIPTS_DIR, '..', '..', 'evryn-team-workspace');
const draft = fs.readFileSync(path.join(SYNC_DIR, 'draft', 'evryn-team-workspace.gitattributes.draft'), 'utf8');
const patterns = draft.split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/)[0]);
const files = gitOk(real, ['ls-files']).split(/\r?\n/).filter(Boolean);
R.note(`real repo: ${real} (HEAD ${gitOk(real, ['rev-parse', '--short', 'HEAD'])}), ${files.length} tracked files`);

const d = mkScratch('attrs');
gitOk(d, ['init', '-q', '-b', 'main']);
fs.writeFileSync(path.join(d, '.gitattributes'), draft);
const all = git(d, ['check-attr', '-z', '--stdin', 'merge'], { input: files.join('\0') + '\0' }).stdout.split('\0');
const matched = [];
for (let k = 0; k + 2 < all.length; k += 3) if (all[k + 2] === 'appendonly') matched.push(all[k]);

// per pattern: a scratch repo with only that one line
let sum = 0;
for (const p of patterns) {
  const dp = mkScratch('attr1');
  gitOk(dp, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(dp, '.gitattributes'), `${p} merge=appendonly\n`);
  const out = git(dp, ['check-attr', '-z', '--stdin', 'merge'], { input: files.join('\0') + '\0' }).stdout.split('\0');
  const m = [];
  for (let k = 0; k + 2 < out.length; k += 3) if (out[k + 2] === 'appendonly') m.push(out[k]);
  sum += m.length;
  R.note(`pattern ${p}: ${m.length} file(s)`);
  for (const f of m) R.note(`    ${f}`);
  R.t(`pattern "${p}" matches at least one real file`, m.length > 0);
}
// "outside the list" = anything matched that is not one of the Admiral's four kinds
const kinds = [
  /^shared\/current-state\/current-state\.md$/,
  /^shared\/projects\/helm\/\d{4}\/check-in-logs\/\d{4}\.[^/]*-check-in-log\.md$/,
  /^shared\/projects\/helm\/\d{4}\/check-in-logs\/evidence\/[^/]*-check-in-log-evidence\.md$/,
  /^shared\/projects\/helm\/\d{4}\/justin-time\/\d{4}\.[^/]*-justin-time\.md$/,
];
const outside = matched.filter((f) => !kinds.some((k) => k.test(f)));
R.note(`all patterns together: ${matched.length} file(s); sum of per-pattern counts ${sum}`);
R.t('no file outside the Admiral\'s list is matched', outside.length === 0, outside.join('\n'));
R.t('no file is matched by two patterns (the per-pattern counts sum to the total)', sum === matched.length);

// year-agnostic (the Admiral's ruling (e)): next year's files match, look-alikes do not
const future = {
  'shared/projects/helm/2027/check-in-logs/2027.01.04-check-in-log.md': true,
  'shared/projects/helm/2027/check-in-logs/evidence/2027.01.04-check-in-log-evidence.md': true,
  'shared/projects/helm/2027/justin-time/2027.01.04-justin-time.md': true,
  'shared/projects/helm/2027/check-in-logs/README.md': false,
  'shared/projects/helm/2027/justin-time/README.md': false,
  'shared/projects/helm/2027/2027.01.04-log-redesign/2027.01.04-check-in-log.md': false,
  'shared/current-state/archive/2027.01.04T09.00-08.00.md': false,
};
const fo = git(d, ['check-attr', '-z', '--stdin', 'merge'], { input: Object.keys(future).join('\0') + '\0' }).stdout.split('\0');
for (let k = 0; k + 2 < fo.length; k += 3) {
  const want = future[fo[k]];
  R.t(`synthetic ${fo[k]}: ${want ? 'a ledger' : 'not a ledger'}`, (fo[k + 2] === 'appendonly') === want, fo[k + 2]);
}
const notMatched = files.filter((f) => /check-in-log|justin-time|current-state\.md/.test(f) && !matched.includes(f));
R.note(`look-alike files NOT matched (for a reader to confirm each is meant to stay out): ${notMatched.length}`);
for (const f of notMatched) R.note(`    ${f}`);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
