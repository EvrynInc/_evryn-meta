#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
// QCA2: breaks qca2-b2-probe's "accepted" pairs down: spacer lines (<= 2 visible chars) versus substantive lost lines.
//   node qca2-b2-breakdown.mjs <subject ledger.mjs> <real evryn-team-workspace>   (read-only: git ls-files / git show)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [libPath, real] = process.argv.slice(2).map((p) => path.resolve(p));
const { checkGrows } = await import(pathToFileURL(libPath).href);
const git = (a) => spawnSync('git', a, { cwd: real, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }).stdout;
const C = 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED';
const kinds = [/^shared\/current-state\/current-state\.md$/, /^shared\/projects\/helm\/\d{4}\/check-in-logs\/\d{4}\.[^/]*-check-in-log\.md$/, /^shared\/projects\/helm\/\d{4}\/check-in-logs\/evidence\/[^/]*-check-in-log-evidence\.md$/, /^shared\/projects\/helm\/\d{4}\/justin-time\/\d{4}\.[^/]*-justin-time\.md$/];
const ledgers = git(['ls-files', '-z']).split('\0').filter((f) => kinds.some((k) => k.test(f)));
let spacer = 0, sub = 0; const subs = [];
for (const f of ledgers) {
  const body = git(['show', `HEAD:${f}`]).replace(/\r\n/g, '\n').split('\n');
  const end = body.findIndex((l) => l.includes(C)); const b = body.slice(0, end < 0 ? body.length : end);
  for (let i = 0; i + 1 < b.length; i++) {
    const e1 = b[i], e2 = b[i + 1];
    if (!e1.trim() || !e2.trim() || e1 === e2) continue;
    if (!checkGrows([...b.slice(0, i), e1, C, ''].join('\n'), [...b.slice(0, i), e2, C, ''].join('\n')).ok) continue;
    if (e1.trim().length <= 2) spacer++; else { sub++; subs.push(`${f.split('/').pop()}:${i + 1}  lost ${JSON.stringify(e1.slice(0, 90))}  writer ${JSON.stringify(e2.slice(0, 90))}`); }
  }
}
console.log(`# qca2-b2-breakdown ${new Date().toISOString()} HEAD ${git(['rev-parse', '--short', 'HEAD']).trim()}`);
console.log(`accepted pairs: spacer lost line (<= 2 visible chars, e.g. ">") ${spacer}; SUBSTANTIVE lost line ${sub}`);
for (const s of subs) console.log(`  ${s}`);
// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
