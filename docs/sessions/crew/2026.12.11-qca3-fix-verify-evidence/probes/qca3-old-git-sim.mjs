#!/usr/bin/env node
// QCA3, lead 3: what the watcher does on a git older than 2.40, which has no `check-attr --source`.
// SIMULATED, not a real old git: a sandbox copy of scripts/sync has the option renamed to one no
// git knows ('--no-such-source'), so `check-attr` fails exactly where it would on an old git.
//   SYNC_SCRATCH=<scratch> node qca3-old-git-sim.mjs <source scripts folder>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = path.resolve(process.argv[2]);
const S = process.env.SYNC_SCRATCH;
const sb = path.join(fs.mkdtempSync(path.join(S, 'oldgit-')), 'scripts');
fs.cpSync(SRC, sb, { recursive: true });
const lib = path.join(sb, 'sync', 'lib', 'ledger.mjs');
const before = fs.readFileSync(lib, 'utf8');
const find = "...(source ? ['--source', source] : [])";
if (before.split(find).length !== 2) { console.log(`NOT APPLIED: ${find} occurs ${before.split(find).length - 1} times`); process.exit(1); }
fs.writeFileSync(lib, before.replace(find, "...(source ? ['--no-such-source', source] : [])"));
const after = fs.readFileSync(lib, 'utf8');
console.log(`# qca3-old-git-sim  ${new Date().toISOString()}  applied: original gone ${after.split(find).length === 1}, new present ${after.includes("'--no-such-source'")}`);
const H = await import(pathToFileURL(path.join(sb, 'sync', 'test', 'helpers.mjs')).href);
const { mkScratch, gitOk, node, write, remoteWithClones, appendAboveCanary, CANARY } = H;
const WATCH = path.join(sb, 'sync', 'watch.mjs');
const L = 'shared/current-state/current-state.md';
const dir = mkScratch('oldgit-m');
const { laptop, desktop } = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
  write(path.join(d, L), `# CS\n\n- one\n\n${CANARY}\n`); write(path.join(d, '.gitattributes'), `${L} merge=appendonly\n`); write(path.join(d, 'f.txt'), 'f\n');
  gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
});
const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 'sim', until: '2026-12-09T18:00:00-08:00' }));
const runW = (extra = []) => node([WATCH, '--once', '--repo', desktop, '--on-file', onFile, '--test-now', '2026-12-09T14:00:00-08:00', '--pidfile', path.join(dir, 'p'), '--state', path.join(dir, 's'), ...extra]);
const w = (extra = []) => { const r = runW(extra); return `exit ${r.status}: ${r.stdout.trim().split(/\r?\n/).pop()}`; };
// 1. only behind (the laptop pushed an append): the gate does not run
appendAboveCanary(path.join(laptop, L), '- laptop'); gitOk(laptop, ['commit', '-q', '-m', 'l', '--', L]); gitOk(laptop, ['push', '-q', 'origin', 'main']);
console.log(`1 behind only (gate not reached):     ${w()}`);
// 2. ahead by one honest append: the gate runs
appendAboveCanary(path.join(desktop, L), '- desktop'); gitOk(desktop, ['commit', '-q', '-m', 'd', '--', L]);
console.log(`2 ahead, --dry-run:                    ${w(['--dry-run'])}`);
{
  const r = runW();
  const lines = r.stdout.trim().split(/\r?\n/);
  console.log(`3 ahead, live: exit ${r.status}; the escalation spans ${lines.length} output lines; FULL stdout follows:`);
  for (const l of lines) console.log(`  | ${l}`);
}
console.log(`4 ahead, live, the next cycle:         ${w()}`);
console.log(`5 the honest commit still unpushed: origin/main..HEAD = ${gitOk(desktop, ['rev-list', '--count', 'origin/main..HEAD'])}`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
