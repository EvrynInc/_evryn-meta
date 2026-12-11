#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// QCA2's watcher probes (scratch only): shapes beside the builder's R-rows.
//   SYNC_SCRATCH=<scratch> node qca2-watch-probe.mjs <subject scripts/sync/test>
// W1 the incoming change RENAMES a file the seat is editing (the overlap list uses `diff --name-only`, which
//    names only a rename's NEW path): does the watcher still wait, count, and leave the folder as found?
// W2 the remote moves between the watcher's fetch and its push (a push race): exercised with a pre-receive
//    hook that lets the remote gain a commit; what does the watcher do, and is the other commit kept?
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const T = path.resolve(process.argv[2]);
const { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, CANARY } = await import(pathToFileURL(path.join(T, 'helpers.mjs')).href);
const WATCH = path.join(T, '..', 'watch.mjs');
const R = recorder('qca2-watch-probe.mjs');
const base = mkScratch('qca2watch');
const WED = '2026-12-09T14:00:00-08:00';
function machines(label) {
  const dir = fs.mkdtempSync(path.join(base, `${label}-`));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, 'f.txt'), 'f\n'); write(path.join(d, 'log.md'), `# Log\n${CANARY}\n`);
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  return { dir, ...m, remote: path.join(dir, 'remote.git'), onFile, state: path.join(dir, 'state.json'), pid: path.join(dir, 'w.pid') };
}
const watch = (m, repo) => node([WATCH, '--once', '--repo', repo, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--state', m.state]);
const last = (r) => r.stdout.trim().split(/\r?\n/).pop();
{ // W1
  const m = machines('w1');
  gitOk(m.laptop, ['mv', 'f.txt', 'g.txt']); gitOk(m.laptop, ['commit', '-q', '-m', 'rename', '--', 'f.txt', 'g.txt']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'f being edited on the desktop\n');
  write(path.join(m.desktop, 'x.txt'), 'x\n'); gitOk(m.desktop, ['add', 'x.txt']); gitOk(m.desktop, ['commit', '-q', '-m', 'x', '--', 'x.txt']); // diverged: a merge commit
  const head = gitOk(m.desktop, ['rev-parse', 'HEAD']);
  const outs = []; for (let k = 0; k < 5; k++) outs.push(watch(m, m.desktop));
  for (const [k, o] of outs.entries()) R.note(`W1 cycle ${k + 1}: exit ${o.status}: ${last(o)}`);
  R.t('W1 an incoming RENAME of a file the seat is editing: cycles 1-4 wait (exit 0), cycle 5 escalates (exit 3)', outs.slice(0, 4).every((o) => o.status === 0) && outs[4].status === 3, outs.map(last).join('\n'));
  R.t('W1 ...and the seat\'s edit, HEAD and the merge state are as found', gitOk(m.desktop, ['rev-parse', 'HEAD']) === head && fs.readFileSync(path.join(m.desktop, 'f.txt'), 'utf8').includes('edited on the desktop') && !fs.existsSync(path.join(m.desktop, '.git', 'MERGE_HEAD')));
  R.t('W1 ...the wait names the real cause (the seat\'s edited file) rather than "git refused" [cosmetic if FAIL]', /f\.txt/.test(outs[0].stdout) && !/git refused/.test(outs[0].stdout), last(outs[0]));
}
{ // W2: the remote gains a commit after the watcher's fetch, before its push
  const m = machines('w2');
  // the laptop's commit is made inside the remote's pre-receive of the DESKTOP's first push attempt is not possible
  // (git locks refs), so race it the honest way: let the desktop be ahead, then the laptop pushes, with NO fetch by
  // the desktop in between: run cycleRepo's push step against a remote that moved since the watcher fetched.
  write(path.join(m.desktop, 'd.txt'), 'desktop work\n'); gitOk(m.desktop, ['add', 'd.txt']); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', 'd.txt']);
  // a pre-receive hook on the remote: the first time the desktop pushes, the laptop's commit lands first
  const marker = path.join(m.dir, 'raced').replace(/\\/g, '/');
  const laptop = m.laptop.replace(/\\/g, '/');
  write(path.join(m.remote, 'hooks', 'pre-receive'), `#!/bin/sh\nif [ ! -f "${marker}" ]; then touch "${marker}"; echo "simulated race: the other machine pushed first" >&2; exit 1; fi\nexit 0\n`);
  write(path.join(m.laptop, 'l.txt'), 'laptop work\n'); gitOk(m.laptop, ['add', 'l.txt']); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'l.txt']);
  const r1 = watch(m, m.desktop); // pushes: refused once by the hook (as GitHub refuses a non-fast-forward)
  gitOk(m.laptop, ['push', '-q', 'origin', 'main']); // the laptop wins the race
  const laptopSha = gitOk(m.laptop, ['rev-parse', 'HEAD']);
  const r2 = watch(m, m.desktop);
  R.note(`W2 cycle 1: exit ${r1.status}: ${last(r1)}`); R.note(`W2 cycle 2: exit ${r2.status}: ${last(r2)}`);
  const remoteHasLaptop = git(m.remote, ['merge-base', '--is-ancestor', laptopSha, 'main']).status === 0;
  R.t('W2 after a refused push and a raced remote, the next cycle merges and pushes, and the other machine\'s commit is KEPT on the remote', r2.status === 0 && remoteHasLaptop, `${last(r1)}\n${last(r2)}`);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
