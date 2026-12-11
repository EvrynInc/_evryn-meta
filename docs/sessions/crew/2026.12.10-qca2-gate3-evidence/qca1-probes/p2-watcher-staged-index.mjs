#!/usr/bin/env node
// QCA1 Gate 2 probe P2: the watcher when a seat has an UNRELATED file STAGED (git add, not yet
// committed) in the shared folder. `git merge` refuses a non-fast-forward merge while the index
// differs from HEAD. Does the watcher escalate, or wait forever with only a status line?
// Also: the same with only an unstaged edit (control), and a fast-forward with a staged file.
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p2-watcher-staged-index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, appendAboveCanary, SYNC_DIR, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';

const R = recorder('P2 watcher vs a staged unrelated file');
const WATCH = path.join(SYNC_DIR, 'watch.mjs');
const DRIVER = path.join(SYNC_DIR, 'appendonly-driver.mjs');
const base = mkScratch('p2');
const fwd = (p) => p.replace(/\\/g, '/');
const WED = '2026-12-09T14:00:00-08:00';
function machines(label) {
  const dir = fs.mkdtempSync(path.join(base, `${label}-`));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, 'log.md'), `# Log\n\n${CANARY}\n`); write(path.join(d, 'f.txt'), 'f\n'); write(path.join(d, 'g.txt'), 'g\n');
    write(path.join(d, '.gitattributes'), 'log.md merge=appendonly\n');
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  return { dir, ...m, onFile, state: path.join(dir, 'state.json'), pid: path.join(dir, 'w.pid') };
}
const watch = (m) => node([WATCH, '--once', '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--state', m.state]);

for (const [label, prep, diverge] of [
  ['staged-unrelated, diverged', (m) => { write(path.join(m.desktop, 'g.txt'), 'g staged by a seat\n'); gitOk(m.desktop, ['add', 'g.txt']); }, true],
  ['unstaged-unrelated, diverged (control)', (m) => { write(path.join(m.desktop, 'g.txt'), 'g edited, not staged\n'); }, true],
  ['staged-unrelated, strictly behind (fast-forward)', (m) => { write(path.join(m.desktop, 'g.txt'), 'g staged\n'); gitOk(m.desktop, ['add', 'g.txt']); }, false],
]) {
  const m = machines(label.replace(/\W+/g, '-').slice(0, 20));
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop entry'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  if (diverge) { write(path.join(m.desktop, 'f.txt'), 'desktop work\n'); gitOk(m.desktop, ['add', 'f.txt']); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', 'f.txt']); }
  prep(m);
  const outs = [];
  for (let k = 0; k < 8; k++) outs.push(watch(m));
  R.note(`--- ${label}`);
  outs.forEach((o, k) => R.note(`cycle ${k + 1}: exit ${o.status} :: ${o.stdout.trim().split('\n').pop()}`));
  const merged = gitOk(m.desktop, ['rev-list', '--count', 'HEAD..origin/main']) === '0';
  const anyEsc = outs.some((o) => o.status === 3);
  R.note(`merged=${merged} escalated=${anyEsc} MERGE_HEAD=${fs.existsSync(path.join(m.desktop, '.git', 'MERGE_HEAD'))} staged now: ${gitOk(m.desktop, ['diff', '--cached', '--name-only']) || '(none)'}`);
  if (label.startsWith('staged-unrelated, diverged')) {
    R.t('P2.1 FINDING CHECK: with an unrelated staged file, the watcher never merges AND never escalates in 8 cycles (silent indefinite wait)', !merged && !anyEsc, outs.map((o) => o.stdout.trim().split('\n').pop()).join('\n'));
  } else if (label.startsWith('unstaged')) {
    R.t('P2.2 control: an unrelated unstaged edit does not block the merge', merged, outs[0].out);
  } else {
    R.note(`P2.3 fast-forward with a staged unrelated file: merged=${merged}`);
  }
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
