#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// build-qca3-work-trip.mjs (ACCS5, Fri 2026-12-11; adapted from ACCS3's build-dca3-work-trip.mjs, itself from
// ACCS2's build-qca2-work-trip.mjs): builds QCA3's work trip from the verbatim <task>, <questions_first> and
// <output_format> blocks in _evryn-meta/docs/protocols/ac-orchestration-protocol.md, filling only <task>'s
// bracket (from qca3-task.md) and adding <isolation>. It proves every unfilled <task> line equals the protocol's.
// Run it only AFTER QCA3's load is verified, so the work trip is not on disk during the load trip.
//   node docs/sessions/crew/2026.12.10-accs3-load-checks/build-qca3-work-trip.mjs "<verification line>"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WT = path.resolve(HERE, '../../../..');
const CODE = path.resolve(WT, '..');
const PROTO = path.join(CODE, '_evryn-meta/docs/protocols/ac-orchestration-protocol.md');
const OUT = path.join(WT, 'docs/sessions/crew/2026.12.11-accs5-qca3-work-trip.md');
const CANARY = 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED';
const verified = process.argv[2];
if (!verified) { console.error('usage: build-qca3-work-trip.mjs "<verification line>"'); process.exit(2); }
const lines = s => { const a = s.split(/\r?\n/); if (a[a.length - 1] === '') a.pop(); return a; };
const proto = lines(fs.readFileSync(PROTO, 'utf8'));
const start = proto.findIndex(l => l.startsWith('## The exact words'));
if (start < 0) throw new Error('protocol: "## The exact words" heading not found');
function block(tag) {
  const a = proto.findIndex((l, i) => i > start && l === `<${tag}>`);
  const b = proto.findIndex((l, i) => i > a && l === `</${tag}>`);
  if (a < 0 || b < 0) throw new Error(`protocol: block <${tag}> not found`);
  return proto.slice(a, b + 1);
}
const task = block('task'), qf = block('questions_first'), of = block('output_format');
const ti = task.findIndex(l => l.startsWith('[the concrete task'));
if (ti < 0) throw new Error('task bracket not found');
const fill = lines(fs.readFileSync(path.join(HERE, 'qca3-task.md'), 'utf8'));
const taskOut = [...task.slice(0, ti), ...fill, ...task.slice(ti + 1)];
let diffs = 0;
task.slice(0, ti).forEach((l, i) => { if (taskOut[i] !== l) diffs++; });
task.slice(ti + 1).forEach((l, i) => { if (taskOut[ti + fill.length + i] !== l) diffs++; });
if (diffs) { console.error(`REFUSED: ${diffs} task line(s) differ`); process.exit(1); }
const header = [
  '# QCA3, work trip (trip 2 of 2)', '',
  '> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.', '>',
  '> Written Fri 2026-12-11 by ACCS5, built by `docs/sessions/crew/2026.12.10-accs3-load-checks/build-qca3-work-trip.mjs` from the verbatim blocks; only `<task>`\'s bracket is filled (from `qca3-task.md` beside the builder), and `<isolation>` is added. Sent by resume only after QCA3\'s load was verified: ' + verified, '',
];
const isolation = [
  '<isolation>',
  'You work in a dedicated worktree on your own branch; you never touch `main`; you never deploy (`railway up`).',
  '',
  'Your worktree is `C:/Users/jbmcg/Evryn/Code/_evryn-meta-accs3-qc`, branch `accs3/sync-verify`. Run every command from inside it, and pull the time with Bash `date`. Set `SYNC_SCRATCH` to a fresh `mktemp -d` folder outside every repo. Commit nothing: leave your report and evidence uncommitted in your worktree. Never push, never merge, never run `git checkout`, `stash`, `merge`, `reset` or `rebase` in any main folder or in any worktree but your own scratch repos, and never change git config, install a hook or driver, or write a `.gitattributes` in any real clone: those go only in scratch repos. Never edit `_evryn-meta/.githooks/`, the worktrees `_evryn-meta-accs1-dc`, `_evryn-meta-accs1-qc`, `_evryn-meta-accs2-qc`, `_evryn-meta-accs3-dc` or `_evryn-meta-csoren1210`, or any file outside your worktree and your scratch folders. Start no session and spawn no subagent. Send nothing outside the company. If a tool call is refused, record it in your report and stop on that path; never route around it.',
  '</isolation>',
];
const doc = [...header, ...taskOut, '', ...qf, '', ...of, '', ...isolation, '', CANARY, ''].join('\n');
fs.writeFileSync(OUT, doc);
console.log(`wrote ${path.relative(WT, OUT)}; task block: 0 unfilled lines differ`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
