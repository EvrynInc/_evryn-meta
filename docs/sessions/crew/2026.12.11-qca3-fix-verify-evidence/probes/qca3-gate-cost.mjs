#!/usr/bin/env node
// QCA3: what the watcher's ledger gate costs when this machine is N commits ahead of GitHub.
//   SYNC_SCRATCH=<scratch> node qca3-gate-cost.mjs <scripts/sync folder> [N ...]
// For each N: a scratch clone N commits ahead, every commit an append to the ledger (the gate's
// most expensive path: the full rule runs per commit), then (a) firstLedgerViolation timed
// directly, median of 3, and (b) one whole watcher cycle in --dry-run, which runs the gate once
// (ahead, not behind). Plus N commits touching a non-ledger file, for the cheap path.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SYNC = path.resolve(process.argv[2] || '');
const Ns = process.argv.slice(3).map(Number).filter(Boolean);
const sizes = Ns.length ? Ns : [10, 50, 200];
const H = await import(pathToFileURL(path.join(SYNC, 'test', 'helpers.mjs')).href);
const LIB = await import(pathToFileURL(path.join(SYNC, 'lib', 'ledger.mjs')).href);
const { mkScratch, gitOk, node, write, remoteWithClones, appendAboveCanary, CANARY } = H;
const WATCH = path.join(SYNC, 'watch.mjs');
const base = mkScratch('qca3-cost');
const L = 'shared/current-state/current-state.md';
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
console.log(`# qca3-gate-cost  ${new Date().toISOString()}  ${gitOk(base, ['--version'])}  sizes ${sizes.join(', ')}`);
console.log('| N ahead | kind | firstLedgerViolation median ms (3 runs) | per commit ms | one --dry-run watcher cycle ms |');
console.log('|---|---|---|---|---|');
for (const N of sizes) {
  for (const kind of ['ledger', 'other']) {
    const dir = fs.mkdtempSync(path.join(base, `n${N}-${kind}-`));
    const { desktop } = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
      write(path.join(d, L), `# Current state\n\n- entry one\n\n${CANARY}\n`);
      write(path.join(d, '.gitattributes'), `${L} merge=appendonly\n`);
      write(path.join(d, 'f.txt'), 'f\n');
      gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
    });
    for (let k = 0; k < N; k++) {
      if (kind === 'ledger') { appendAboveCanary(path.join(desktop, L), `- entry ${k}: some text about the work done today`); gitOk(desktop, ['commit', '-q', '-m', `e${k}`, '--', L]); }
      else { write(path.join(desktop, 'f.txt'), `f ${k}\n`); gitOk(desktop, ['commit', '-q', '-m', `f${k}`, '--', 'f.txt']); }
    }
    const xs = [];
    let v;
    for (let r = 0; r < 3; r++) { const t0 = process.hrtime.bigint(); v = LIB.firstLedgerViolation(desktop, 'origin/main..HEAD'); xs.push(Number(process.hrtime.bigint() - t0) / 1e6); }
    const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 'cost', until: '2026-12-09T18:00:00-08:00' }));
    const t1 = process.hrtime.bigint();
    const w = node([WATCH, '--once', '--dry-run', '--repo', desktop, '--on-file', onFile, '--test-now', '2026-12-09T14:00:00-08:00', '--pidfile', path.join(dir, 'p'), '--state', path.join(dir, 's')]);
    const wms = Number(process.hrtime.bigint() - t1) / 1e6;
    const m = median(xs);
    console.log(`| ${N} | ${kind} | ${m.toFixed(0)} | ${(m / N).toFixed(1)} | ${wms.toFixed(0)} (exit ${w.status}${v ? '; VIOLATION?!' : ''}${/WOULD PUSH/.test(w.stdout) ? '; WOULD PUSH' : ''}) |`);
  }
}
console.log('# done');

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
