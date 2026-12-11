#!/usr/bin/env node
// QCA1 Gate 2 probe P8:
//   (a) a STALE ledger lock (left by a killed watcher or appender, 10 minutes old): does the watcher
//       ever escalate, or wait on it forever? (R13 tests a fresh lock once.)
//   (b) the fix sketch for P4.7, tried on a COPY: ledger-check with `check-attr --cached` reads the
//       commit's own .gitattributes, so an uncommitted attribute edit no longer turns the check off.
//   (c) a hook-refused watcher merge with a seat's UNRELATED uncommitted edit in the folder: after the
//       watcher's `git merge --abort`, is the seat's edit intact?
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p8-retry-bounds-and-fixes.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, appendAboveCanary, SYNC_DIR, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';
import { buildCode, TEAM_LEDGER } from '../../../../../scripts/sync/test/fixture-code.mjs';

const R = recorder('P8 retry bounds, a fix sketch on a copy, abort with a dirty tree');
const WATCH = path.join(SYNC_DIR, 'watch.mjs');
const DRIVER = path.join(SYNC_DIR, 'appendonly-driver.mjs');
const base = mkScratch('p8');
const fwd = (p) => p.replace(/\\/g, '/');
const WED = '2026-12-09T14:00:00-08:00';

// (a)
{
  const dir = fs.mkdtempSync(path.join(base, 'stale-'));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, 'log.md'), `# Log\n\n${CANARY}\n`); write(path.join(d, '.gitattributes'), 'log.md merge=appendonly\n');
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  const lock = path.join(m.desktop, 'log.md.lock'); fs.writeFileSync(lock, '');
  const old = new Date(Date.now() - 10 * 60 * 1000); fs.utimesSync(lock, old, old);
  const outs = [];
  for (let k = 0; k < 8; k++) outs.push(node([WATCH, '--once', '--repo', m.desktop, '--on-file', onFile, '--test-now', WED, '--pidfile', path.join(dir, 'p'), '--state', path.join(dir, 's')]));
  outs.forEach((o, k) => R.note(`cycle ${k + 1}: exit ${o.status} :: ${o.stdout.trim().split('\n').pop()}`));
  R.t('P8.1 FINDING CHECK: a 10-minute-old ledger lock: 8 cycles, never merged, never escalated (silent indefinite wait; append-entry would call it stale at 2 min)',
    outs.every((o) => o.status === 0) && gitOk(m.desktop, ['rev-list', '--count', 'HEAD..origin/main']) !== '0');
}

// (b) fix sketch, on a copy of the drafted hooks in scratch only
{
  const b = fs.mkdtempSync(path.join(base, 'cached-'));
  const { code, dirs } = buildCode(b);
  const t = dirs['evryn-team-workspace'];
  const lc = path.join(code, '_evryn-meta', 'scripts', 'sync', 'hooks', 'ledger-check.mjs');
  const src = fs.readFileSync(lc, 'utf8');
  const find = "const ledgers = new Set(ledgersAmong('.', candidates));";
  const patched = src.replace(find, "const ledgers = new Set(ledgersAmong('.', candidates, { cached: true }));");
  R.t('P8.2 the fix applied to the scratch copy (proof: the cached form is now present once)', patched !== src && patched.split('{ cached: true }').length === 2);
  fs.writeFileSync(lc, patched);
  const ga = path.join(t, '.gitattributes'); const keep = fs.readFileSync(ga, 'utf8');
  fs.writeFileSync(ga, keep.split(/\r?\n/).filter((l) => !l.startsWith('shared/current-state/')).join('\n'));
  write(path.join(t, TEAM_LEDGER), `# wiped\n${CANARY}\n`);
  let r = git(t, ['commit', '-m', 'wipe', '--', TEAM_LEDGER]);
  R.t('P8.3 with --cached, the same uncommitted-attribute wipe (P4.7) is REFUSED', r.status !== 0 && /may only grow/.test(r.out), r.out);
  fs.writeFileSync(ga, keep); gitOk(t, ['checkout', '--', TEAM_LEDGER]);
  appendAboveCanary(path.join(t, TEAM_LEDGER), '- ok'); r = git(t, ['commit', '-m', 'append', '--', TEAM_LEDGER]);
  R.t('P8.4 ...and an ordinary append still passes under --cached', r.status === 0, r.out);
  write(path.join(t, 'shared', 'projects', 'helm', '2026', 'justin-time', 'new.md'), `# JT\n- a\n- b\n${CANARY}\n`);
  gitOk(t, ['add', 'shared/projects/helm/2026/justin-time/new.md']); gitOk(t, ['commit', '-q', '-m', 'jt', '--', 'shared/projects/helm/2026/justin-time/new.md']);
  write(path.join(t, 'shared', 'projects', 'helm', '2026', 'justin-time', 'new.md'), `# JT wiped\n${CANARY}\n`);
  r = git(t, ['commit', '-m', 'jt wipe', '--', 'shared/projects/helm/2026/justin-time/new.md']);
  R.t('P8.5 ...and a pattern-matched ledger rewrite is still refused under --cached', r.status !== 0, r.out);
}

// (c) abort with an unrelated dirty file in the folder
{
  const b = fs.mkdtempSync(path.join(base, 'abort-'));
  const { code, remotes, dirs } = buildCode(b);
  const desk = dirs['evryn-team-workspace'];
  gitOk(desk, ['config', 'merge.appendonly.driver', `node ${fwd(path.join(code, '_evryn-meta', 'scripts', 'sync', 'appendonly-driver.mjs'))} %O %A %B`]);
  const lap = path.join(b, 'lap'); gitOk(b, ['clone', '-q', path.join(remotes, 'evryn-team-workspace.git'), lap]);
  appendAboveCanary(path.join(lap, TEAM_LEDGER), '- laptop'); gitOk(lap, ['commit', '-q', '-m', 'l', '--', TEAM_LEDGER]); gitOk(lap, ['push', '-q', 'origin', 'main']);
  write(path.join(desk, 'local.txt'), 'x\n'); gitOk(desk, ['add', 'local.txt']); gitOk(desk, ['commit', '-q', '-m', 'local', '--', 'local.txt']);
  write(path.join(desk, 'README.md'), '# a seat is editing this right now\n'); // unrelated, uncommitted
  const hook = path.join(code, '_evryn-meta', '.githooks', 'commit-msg'); const saved = fs.readFileSync(hook, 'utf8');
  fs.writeFileSync(hook, '#!/bin/sh\necho "sync commit-msg: REFUSED. (probe sabotage)" >&2\nexit 1\n');
  const onFile = path.join(b, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  const w = node([WATCH, '--once', '--repo', desk, '--on-file', onFile, '--test-now', WED, '--pidfile', path.join(b, 'p'), '--state', path.join(b, 's')]);
  fs.writeFileSync(hook, saved);
  R.note(`hook-refused merge with a dirty unrelated file: exit ${w.status} :: ${w.stdout.trim().split('\n').pop()}`);
  R.t('P8.6 after the watcher aborts its own refused merge, the seat\'s unrelated uncommitted edit is intact and nothing is mid-merge',
    w.status === 3 && fs.readFileSync(path.join(desk, 'README.md'), 'utf8').includes('a seat is editing') && !fs.existsSync(path.join(desk, '.git', 'MERGE_HEAD')), w.out);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
