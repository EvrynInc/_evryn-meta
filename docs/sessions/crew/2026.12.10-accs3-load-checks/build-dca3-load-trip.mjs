#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// build-dca3-load-trip.mjs (ACCS3, Thu 2026-12-10): builds DCA3's load trip from the verbatim blocks in
// _evryn-meta/docs/protocols/ac-orchestration-protocol.md ("The exact words"), filling only the brackets,
// then proves it: every block line in the output must equal the protocol's line except the filled ones.
// Adapted from ACCS2's build-qca2-load-trip.mjs: the same method, a DC target, DCA3's worktree.
//
// usage (from the _evryn-meta-csoren1210 worktree):
//   node docs/sessions/crew/2026.12.10-accs3-load-checks/build-dca3-load-trip.mjs
// It reads the protocol from the main _evryn-meta folder (the copy every spinner loads), enumerates
// scripts/sync/ at the DCA3 worktree's HEAD with `git ls-files`, counts each file's lines on disk, and
// writes docs/sessions/crew/2026.12.10-accs3-dca3-load-trip.md plus dca3-expected.txt beside this script.
// Method notes carried from ACCS1's two traps: every path here uses forward slashes, and the header text
// comes from a separate file (dca3-header.md), never from a template literal.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WT = path.resolve(HERE, '../../../..');                 // the _evryn-meta-csoren1210 worktree
const CODE = path.resolve(WT, '..');                            // the shared parent
const PROTO = path.join(CODE, '_evryn-meta/docs/protocols/ac-orchestration-protocol.md');
const DCWT = '_evryn-meta-accs3-dc';
const OUT = path.join(WT, 'docs/sessions/crew/2026.12.10-accs3-dca3-load-trip.md');
const EXP = path.join(HERE, 'dca3-expected.txt');
const CANARY = 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED';

const lines = s => { const a = s.split(/\r?\n/); if (a[a.length - 1] === '') a.pop(); return a; };
const proto = lines(fs.readFileSync(PROTO, 'utf8'));

// Slice a block by its line-anchored opening and closing tags, inside "The exact words" section.
const start = proto.findIndex(l => l.startsWith('## The exact words'));
if (start < 0) throw new Error('protocol: "## The exact words" heading not found');
function block(tag) {
  const a = proto.findIndex((l, i) => i > start && l === `<${tag}>`);
  const b = proto.findIndex((l, i) => i > a && l === `</${tag}>`);
  if (a < 0 || b < 0) throw new Error(`protocol: block <${tag}> not found`);
  return proto.slice(a, b + 1);
}
const identity = block('identity'), load = block('mandatory_load'), receipts = block('receipts');

// The file list: base files, then every file in scripts/sync/ at the DCA3 worktree's HEAD except test/proven/.
const base = [
  ['_evryn-meta/.claude/agents/dc.md', 'your operating manual'],
  ['_evryn-meta/docs/current-state.md', 'the build-level snapshot'],
  ['_evryn-meta/docs/hub/roadmap.md', 'the Hub'],
  ['_evryn-meta/docs/hub/technical-vision.md', 'the technical-vision spoke'],
  ['_evryn-meta/docs/repo-inventory.md', 'every Evryn repo, its canonical branch and status'],
  ['_evryn-meta/docs/protocols/ac-writing-protocol.md', 'the writing protocol, for any prose you write'],
  ['evryn-team-workspace/CLAUDE.md', 'its "Commit discipline" section', '45-71'],
  ['_evryn-meta/scripts/append-entry.mjs', 'appends to a shared file under a lock'],
  ['_evryn-meta/.githooks/pre-commit', 'the pre-commit hook in the hooks folder every active repo points at (`core.hooksPath`)'],
  ['_evryn-meta/scripts/scan-control-chars.js', 'the scanner that hook runs'],
  ['_evryn-meta/scripts/hooks-coverage.mjs', 'reports and installs `core.hooksPath` across the repos'],
];
const sync = execFileSync('git', ['-C', path.join(CODE, DCWT), 'ls-files', 'scripts/sync'], { encoding: 'utf8' })
  .trim().split('\n').filter(f => f && !f.startsWith('scripts/sync/test/proven/'));
const head = execFileSync('git', ['-C', path.join(CODE, DCWT), 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const branch = execFileSync('git', ['-C', path.join(CODE, DCWT), 'branch', '--show-current'], { encoding: 'utf8' }).trim();
const entries = [...base, ...sync.map(f => [`${DCWT}/${f}`, null])];

const list = [], exp = [];
for (const [p, desc, range] of entries) {
  const L = lines(fs.readFileSync(path.join(CODE, p), 'utf8'));
  const hasCanary = L[L.length - 1].includes('FULL FILE LOADED');
  let span;
  if (range) span = `lines ${range.replace('-', '–')} only`;
  else if (hasCanary) span = `(full — ${L.length} lines; read to the bottom canary${p.endsWith('.mjs') || p.endsWith('.js') || p.endsWith('.sh') ? (L[L.length - 1].startsWith('//') ? ', a `//` comment' : '') : ''})`;
  else span = `(full — ${L.length} lines)`;
  list.push(`- \`${p}\` ${span}${desc ? ` — ${desc}` : ''}`);
  exp.push(range ? `${p}\t${range}` : p);
}
const noCanary = entries.filter(([p, , r]) => !r && !lines(fs.readFileSync(path.join(CODE, p), 'utf8')).pop().includes('FULL FILE LOADED')).map(([p]) => p);
const note = `All files under \`${DCWT}/scripts/sync/\` above are the \`scripts/sync/\` folder of the worktree \`${DCWT}\` (branch \`${branch}\`, commit \`${head}\`), every file in it except \`test/proven/\`. These ${noCanary.length} files carry no canary by design: ${noCanary.map(p => '`' + p.split('/').pop() + '`').join(', ')}; for those, "full" means line 1 through the true final line, verified against the stated count. Line counts were taken with \`node\` (lines in the file, a final empty element dropped); they are a hypothesis: trust your own read to the canary or final line, and flag any difference.`;

// Fill the brackets.
const fill = (arr, from, to) => {
  const i = arr.findIndex(l => l.includes(from));
  if (i < 0) throw new Error(`bracket not found: ${from}`);
  arr[i] = arr[i].replace(from, to); return i;
};
const id = [...identity], ld = [...load];
const filled = { identity: [], mandatory_load: [] };
filled.identity.push(fill(id, 'You are a [DC/QC/OC] spun', 'You are a DC, designated **DCA3**, spun'));
filled.identity.push(fill(id, '[_evryn-meta/.claude/agents/dc.md | _evryn-meta/.claude/agents/qc.md | _evryn-meta/.claude/agents/oc.md]', '_evryn-meta/.claude/agents/dc.md'));
const loadFrom = ld.find(l => l.startsWith('Load [your Startup Context Cascade')).match(/^Load (\[[^\]]*\])/)[1];
filled.mandatory_load.push(fill(ld, loadFrom, 'the files listed below, which together make up your startup context'));
filled.mandatory_load.push(fill(ld, '[DC | QC | OC | AC | Soren | Mira | …]', 'DC'));
const li = ld.findIndex(l => l.startsWith('- [explicit file list'));
if (li < 0) throw new Error('file-list bracket not found');
const ldOut = [...ld.slice(0, li), ...list, '', note, ...ld.slice(li + 1)];

// Prove: every unfilled block line equals the protocol's line.
let diffs = 0;
const check = (name, src, out, filledIdx) => src.forEach((l, i) => { if (!filledIdx.includes(i) && out[i] !== l) { diffs++; console.error(`DIFF ${name}:${i}`); } });
check('identity', identity, id, filled.identity);
check('mandatory_load', load, ld, [...filled.mandatory_load, li]);
const outLoadTail = ldOut.slice(li + list.length + 2), srcLoadTail = load.slice(li + 1);
srcLoadTail.forEach((l, i) => { if (outLoadTail[i] !== l) { diffs++; console.error(`DIFF mandatory_load tail:${i}`); } });
if (diffs) { console.error(`REFUSED: ${diffs} block line(s) differ from the protocol`); process.exit(1); }

const header = lines(fs.readFileSync(path.join(HERE, 'dca3-header.md'), 'utf8'));
const doc = [...header, '', ...id, '', ...ldOut, '', ...receipts, '', CANARY, ''].join('\n');
fs.writeFileSync(OUT, doc);
fs.writeFileSync(EXP, exp.join('\n') + '\n');
console.log(`wrote ${path.relative(WT, OUT)} (${entries.length} files; ${noCanary.length} without canary) and ${path.relative(WT, EXP)}; protocol diff: 0 unfilled lines differ`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
