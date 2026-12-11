#!/usr/bin/env node
// QCA1 Gate 2 probe P3: what a --dry-run cycle actually changes, byte for byte, INCLUDING .git
// (the builder's R12 snapshot skips .git), and whether the watcher's `git status` takes the
// optional index lock that a seat's concurrent `git add`/`git commit` would collide with.
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p3-dryrun-bytes-and-locks.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, appendAboveCanary, SYNC_DIR, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';

const R = recorder('P3 dry-run bytes (incl. .git) and the optional index lock');
const WATCH = path.join(SYNC_DIR, 'watch.mjs');
const DRIVER = path.join(SYNC_DIR, 'appendonly-driver.mjs');
const base = mkScratch('p3');
const fwd = (p) => p.replace(/\\/g, '/');
const WED = '2026-12-09T14:00:00-08:00';
const dir = fs.mkdtempSync(path.join(base, 'm-'));
const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
  write(path.join(d, 'log.md'), `# Log\n\n${CANARY}\n`); write(path.join(d, 'f.txt'), 'f\n');
  for (let k = 0; k < 200; k++) write(path.join(d, 'many', `n${k}.txt`), `${k}\n`);
  write(path.join(d, '.gitattributes'), 'log.md merge=appendonly\n');
  gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
});
for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
const args = (extra = []) => [WATCH, '--once', '--repo', m.desktop, '--on-file', onFile, '--test-now', WED, '--pidfile', path.join(dir, 'w.pid'), '--state', path.join(dir, 's.json'), ...extra];

function hashTree(root) {
  const out = new Map();
  const walk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const q = path.join(p, e.name);
      if (e.isDirectory()) walk(q); else out.set(path.relative(root, q).replace(/\\/g, '/'), crypto.createHash('sha1').update(fs.readFileSync(q)).digest('hex'));
    }
  };
  walk(root);
  return out;
}
const diffMaps = (a, b) => {
  const ch = [];
  for (const [k, v] of b) if (!a.has(k)) ch.push(`+ ${k}`); else if (a.get(k) !== v) ch.push(`~ ${k}`);
  for (const k of a.keys()) if (!b.has(k)) ch.push(`- ${k}`);
  return ch.sort();
};

// behind (laptop pushed) and ahead (desktop committed), already fetched once
appendAboveCanary(path.join(m.laptop, 'log.md'), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
write(path.join(m.desktop, 'f.txt'), 'desk\n'); gitOk(m.desktop, ['add', 'f.txt']); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', 'f.txt']);
gitOk(m.desktop, ['fetch', '-q']);
// make 50 tracked files stat-dirty (same content, new mtime) so any `git status` has a refresh to write
const later = new Date(Date.now() + 5000);
for (let k = 0; k < 50; k++) fs.utimesSync(path.join(m.desktop, 'many', `n${k}.txt`), later, later);
const before = hashTree(m.desktop);
const r = node(args(['--dry-run']));
const after = hashTree(m.desktop);
const changed = diffMaps(before, after);
R.note(`dry-run cycle: exit ${r.status} :: ${r.stdout.trim().split('\n').pop()}`);
R.note(`files changed anywhere in the clone (incl. .git) by ONE dry-run cycle (${changed.length}):`);
for (const c of changed) R.note(`    ${c}`);
R.t('P3.1 RECORDED: a dry-run cycle rewrites .git/index (the watcher\'s `git status` refreshes and writes it)', changed.includes('~ .git/index'), changed.join('\n'));
R.note(`P3.2 FETCH_HEAD changed: ${changed.some((c) => /FETCH_HEAD/.test(c))}; loose objects written (merge-tree --write-tree): ${changed.filter((c) => /objects\//.test(c)).length}`);

// The optional lock: race the watcher's behind-cycle `git status` against a seat's add+commit loop.
// (Each watcher cycle here is behind, so each runs `git status` once; dry-run so it never merges.)
// The watcher loop runs in ONE independent shell process (the seat loop below is synchronous and
// would starve an in-process respawn loop; a first version of this probe made exactly that mistake).
const stopFile = path.join(dir, 'stop'); const countFile = path.join(dir, 'count');
const q = (s) => `'${String(s).replace(/\\/g, '/')}'`;
const cmd = `n=0; while [ ! -f ${q(stopFile)} ]; do ${q(process.execPath)} ${args(['--dry-run']).map(q).join(' ')} >/dev/null 2>&1; n=$((n+1)); echo $n > ${q(countFile)}; done`;
const wl = spawn('sh', ['-c', cmd], { stdio: 'ignore' });
const wDone = new Promise((res) => wl.on('close', res));
let fails = 0, ok = 0; const samples = [];
const t0 = Date.now();
for (let k = 0; Date.now() - t0 < 25000; k++) {
  for (let j = 0; j < 50; j++) fs.utimesSync(path.join(m.desktop, 'many', `n${(k + j) % 200}.txt`), new Date(Date.now() + j), new Date(Date.now() + j));
  write(path.join(m.desktop, 'seat.txt'), `seat ${k}\n`);
  const a = git(m.desktop, ['add', 'seat.txt']);
  const c = a.status === 0 ? git(m.desktop, ['commit', '-q', '-m', `seat ${k}`, '--', 'seat.txt']) : a;
  if (c.status === 0) ok++; else { fails++; if (samples.length < 3) samples.push(c.out.trim().split('\n')[0]); }
}
fs.writeFileSync(stopFile, ''); await wDone;
const watcherRuns = fs.existsSync(countFile) ? fs.readFileSync(countFile, 'utf8').trim() : '0';
R.note(`race, 25 s: seat add+commit ok ${ok}, failed ${fails}; watcher dry-run cycles ${watcherRuns}`);
for (const s of samples) R.note(`    sample failure: ${s}`);
R.note(`P3.3 seats colliding with the watcher's index lock in 25 s: ${fails} (recorded, not asserted either way)`);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
