#!/usr/bin/env node
// QCA1 Gate 2 probe P7: the fail-safe direction beyond the builder's F1-F5. How far does a missing
// refuse-amend.sh reach (prepare-commit-msg runs for merges, cherry-picks, reverts and rebase
// steps too, and --no-verify cannot skip it)? What does an unrecognised index file name do? What
// does the INLINED alternative the builder proposes look like in the same seat?
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p7-failsafe.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder } from '../../../../../scripts/sync/test/helpers.mjs';
import { buildCode } from '../../../../../scripts/sync/test/fixture-code.mjs';

const R = recorder('P7 fail-safe reach of the drafted hooks');
const base = mkScratch('p7');
const { code, dirs } = buildCode(base);
const d = dirs['evryn-backend'];
const gd = path.join(d, '.git');
let n = 0;
const commit = (f) => { write(path.join(d, f), `x ${++n}\n`); gitOk(d, ['add', f]); gitOk(d, ['commit', '-q', '-m', f, '--', f]); };
const firstErr = (r) => r.out.trim().split('\n').find((l) => /CANNOT|REFUSED|error|fatal|hook/i.test(l)) || r.out.trim().split('\n')[0];

// set up: an unpushed lane with 2 commits behind a moved main, a commit to cherry-pick, a merge to do
gitOk(d, ['checkout', '-q', '-b', 'lane']); commit('l1.txt'); commit('l2.txt');
gitOk(d, ['checkout', '-q', 'main']); commit('m1.txt'); const pick = gitOk(d, ['rev-parse', 'HEAD']);
gitOk(d, ['checkout', '-q', '-b', 'side', 'HEAD~1']); commit('s1.txt'); gitOk(d, ['checkout', '-q', 'main']);

const amend = path.join(code, '_evryn-meta', 'scripts', 'sync', 'hooks', 'refuse-amend.sh');
fs.renameSync(amend, `${amend}.away`);
try {
  let r = git(d, ['merge', '--no-edit', 'side']);
  R.note(`missing refuse-amend.sh, git merge --no-edit side: exit ${r.status} :: ${firstErr(r)}; MERGE_HEAD left=${fs.existsSync(path.join(gd, 'MERGE_HEAD'))}`);
  R.t('P7.1 a missing refuse-amend.sh also refuses every MERGE (the watcher\'s included)', r.status !== 0, r.out);
  git(d, ['merge', '--abort']);
  r = git(d, ['merge', '--no-edit', '--no-verify', 'side']);
  R.t('P7.2 ...and `git merge --no-verify` does not get past it', r.status !== 0, r.out);
  git(d, ['merge', '--abort']);
  gitOk(d, ['checkout', '-q', 'lane']);
  r = git(d, ['rebase', 'main']);
  const mid = fs.existsSync(path.join(gd, 'rebase-merge')) || fs.existsSync(path.join(gd, 'rebase-apply'));
  R.note(`missing refuse-amend.sh, git rebase main (unpushed lane): exit ${r.status} :: ${firstErr(r)}; rebase left IN PROGRESS=${mid}`);
  R.t('P7.3 FINDING CHECK: ...a rebase of an unpushed lane stops part-way and leaves a REBASE IN PROGRESS in the folder', r.status !== 0 && mid, r.out);
  git(d, ['rebase', '--abort']);
  gitOk(d, ['checkout', '-q', 'side']);
  r = git(d, ['cherry-pick', pick]);
  R.note(`missing refuse-amend.sh, git cherry-pick: exit ${r.status} :: ${firstErr(r)}; CHERRY_PICK_HEAD left=${fs.existsSync(path.join(gd, 'CHERRY_PICK_HEAD'))}`);
  git(d, ['cherry-pick', '--abort']);
  gitOk(d, ['checkout', '-q', 'main']);
} finally { fs.renameSync(`${amend}.away`, amend); }

// an unrecognised index file name (as a git upgrade might produce) refuses, loudly
write(path.join(d, 'u.txt'), 'u\n'); gitOk(d, ['add', 'u.txt']);
const custom = path.join(gd, 'custom-index');
fs.copyFileSync(path.join(gd, 'index'), custom);
let r = git(d, ['commit', '-m', 'custom index'], { env: { GIT_INDEX_FILE: custom } });
R.note(`bare commit with GIT_INDEX_FILE=custom-index: exit ${r.status} :: ${firstErr(r)}`);
R.t('P7.4 an unrecognised index file name is refused with the "unrecognized commit mode" message', r.status !== 0 && /unrecognized commit mode/.test(r.out), r.out);
r = git(d, ['commit', '-m', 'custom index by path', '--', 'u.txt'], { env: { GIT_INDEX_FILE: custom } });
R.note(`by-path commit with GIT_INDEX_FILE=custom-index: exit ${r.status} :: ${firstErr(r)}`);

// the INLINED alternative: a prepare-commit-msg with the check in the hook file and no other file
const hooksDir = path.join(code, '_evryn-meta', '.githooks');
const draftPcm = fs.readFileSync(path.join(hooksDir, 'prepare-commit-msg'), 'utf8');
const inline = '#!/bin/sh\n# inlined amend check (QCA1 probe of the builder\'s proposal)\nif [ "${2:-}" = "commit" ] && [ "${3:-}" = "HEAD" ]; then\n  echo "sync prepare-commit-msg: REFUSED: this is \'git commit --amend\' (or -c/-C HEAD). Make a new commit instead." >&2\n  exit 1\nfi\nexit 0\n';
fs.writeFileSync(path.join(hooksDir, 'prepare-commit-msg'), inline);
fs.renameSync(amend, `${amend}.away`);
try {
  write(path.join(d, 'i.txt'), 'i\n'); gitOk(d, ['add', 'i.txt']);
  r = git(d, ['commit', '-m', 'inline ok', '--', 'i.txt']);
  R.t('P7.5 with the check INLINED, a missing scripts/sync/hooks/refuse-amend.sh no longer blocks commits', r.status === 0, r.out);
  r = git(d, ['commit', '--amend', '--no-edit', '--', 'i.txt']);
  R.t('P7.6 ...and the inlined check still refuses --amend --no-edit', r.status !== 0 && /amend/.test(r.out), r.out);
} finally { fs.renameSync(`${amend}.away`, amend); fs.writeFileSync(path.join(hooksDir, 'prepare-commit-msg'), draftPcm); }
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
