#!/usr/bin/env node
// QCA3: item 8. Does session-death-probe.md name ONE heartbeat path, the ruled one, everywhere?
//   node qca3-probe-path-check.mjs <path to session-death-probe.md>
// Every token ending in session-death-probe/heartbeat.json is collected; all must equal the
// Admiral's path, there must be exactly three, and no job-tmp (.claude/jobs) path may remain.
import fs from 'node:fs';

const f = process.argv[2];
const text = fs.readFileSync(f, 'utf8');
const RULED = 'C:/Users/jbmcg/AppData/Local/Temp/session-death-probe/heartbeat.json';
const found = text.match(/[^\s"'`(]*session-death-probe\/heartbeat\.json/g) || [];
let pass = 0, fail = 0;
const t = (name, cond, detail) => { if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name}${detail ? `\n     detail: ${detail}` : ''}`); } };
console.log(`# qca3-probe-path-check  ${f}`);
for (const p of found) console.log(`     found: ${p}`);
t('the file names the heartbeat path exactly three times', found.length === 3, `${found.length}`);
t('every one is the ruled path', found.length > 0 && found.every((p) => p === RULED), found.join(' | '));
t('no job-tmp (.claude/jobs) path remains', !/\.claude\/jobs/.test(text));
console.log(`# ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
