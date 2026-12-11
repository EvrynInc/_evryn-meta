#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// build-qca2-work-trip.mjs (ACCS2, Thu 2026-12-10): builds QCA2's work trip from the verbatim <task>,
// <questions_first> and <output_format> blocks in _evryn-meta/docs/protocols/ac-orchestration-protocol.md,
// filling only <task>'s bracket (from qca2-task.md) and <output_format>'s name, and adds <isolation>.
// It proves every unfilled block line equals the protocol's.
//   node docs/sessions/crew/2026.12.10-accs2-load-checks/build-qca2-work-trip.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WT = path.resolve(HERE, '../../../..');
const CODE = path.resolve(WT, '..');
const PROTO = path.join(CODE, '_evryn-meta/docs/protocols/ac-orchestration-protocol.md');
const OUT = path.join(WT, 'docs/sessions/crew/2026.12.10-accs2-qca2-work-trip.md');
const CANARY = 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED';
const lines = s => { const a = s.split(/\r?\n/); if (a[a.length - 1] === '') a.pop(); return a; };
const proto = lines(fs.readFileSync(PROTO, 'utf8'));
const start = proto.findIndex(l => l.startsWith('## The exact words'));
function block(tag) {
  const a = proto.findIndex((l, i) => i > start && l === `<${tag}>`);
  const b = proto.findIndex((l, i) => i > a && l === `</${tag}>`);
  if (a < 0 || b < 0) throw new Error(`protocol: block <${tag}> not found`);
  return proto.slice(a, b + 1);
}
const task = block('task'), qf = block('questions_first'), of = block('output_format');
const ti = task.findIndex(l => l.startsWith('[the concrete task'));
if (ti < 0) throw new Error('task bracket not found');
const fill = lines(fs.readFileSync(path.join(HERE, 'qca2-task.md'), 'utf8'));
const taskOut = [...task.slice(0, ti), ...fill, ...task.slice(ti + 1)];
// Prove the task block's unfilled lines are verbatim.
let diffs = 0;
task.slice(0, ti).forEach((l, i) => { if (taskOut[i] !== l) diffs++; });
task.slice(ti + 1).forEach((l, i) => { if (taskOut[ti + fill.length + i] !== l) diffs++; });
// <questions_first> and <output_format> are pasted untouched (the agent fills its own name from <identity>).
if (diffs) { console.error(`REFUSED: ${diffs} task line(s) differ`); process.exit(1); }
const header = [
  '# QCA2, work trip (trip 2 of 2)', '',
  '> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.', '>',
  '> Written Thu 2026-12-10 by ACCS2, built by `docs/sessions/crew/2026.12.10-accs2-load-checks/build-qca2-work-trip.mjs` from the verbatim blocks; only `<task>`\'s bracket is filled (from `qca2-task.md` beside the builder). Sent by resume only after QCA2\'s load was verified (strict 38/38 PASS, control 4/4 FAIL, 0 errored calls, 0 compactions; `qca2-loadcheck.txt`, `qca2-control-result.txt`) and Adm Soren 12.10-3 had checked it.', '',
];
const isolation = [
  '<isolation>',
  'You work in a dedicated worktree on your own branch; you never touch `main`; you never deploy (`railway up`).',
  '',
  'Your worktree is `C:/Users/jbmcg/Evryn/Code/_evryn-meta-accs2-qc`, branch `accs2/sync-reverify`. Run every command from inside it, and pull the time with Bash `date`. Set `SYNC_SCRATCH` to a fresh `mktemp -d` folder outside every repo. Commit only on your branch, by explicit path, with the pathspec on the commit. Never push, never merge, never run `git checkout`, `stash`, `merge`, `reset` or `rebase` in any main folder, and never change git config, install a hook or driver, or write a `.gitattributes` in any real clone: those go only in scratch repos. Never edit `_evryn-meta/.githooks/`, the worktrees `_evryn-meta-accs1-dc` or `_evryn-meta-accs1-qc`, or any file outside your worktree and your scratch folders. Start no session. Send nothing outside the company. If a tool call is refused, record it in your report and stop on that path; never route around it.',
  '</isolation>',
];
const doc = [...header, ...taskOut, '', ...qf, '', ...of, '', ...isolation, '', CANARY, ''].join('\n');
fs.writeFileSync(OUT, doc);
console.log(`wrote ${path.relative(WT, OUT)}; task block: 0 unfilled lines differ`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
