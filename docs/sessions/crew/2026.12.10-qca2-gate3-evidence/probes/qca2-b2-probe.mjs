#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// QCA2's probe of the B2 correction rule (scripts/sync/lib/ledger.mjs), on REAL ledger text, read-only.
//   node qca2-b2-probe.mjs <subject scripts/sync/lib/ledger.mjs> <real evryn-team-workspace>
// 1. Real-entry B2 simulation: for every pair of consecutive non-blank lines (E1, E2) in every real ledger,
//    is "E1 (the other machine's entry) overwritten by E2 (the writer's entry)" accepted as a correction?
//    Each acceptance is a loss the hook would commit. Real neighbouring entries stand in for the two sides.
// 2. Constructed shapes: losses the rule lets through, and an honest edit it refuses.
// Reads the real repo only with `git ls-files` / `git show HEAD:<path>`. Writes nothing.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [libPath, real] = process.argv.slice(2).map((p) => path.resolve(p));
const { checkGrows, resembles } = await import(pathToFileURL(libPath).href);
const git = (args) => spawnSync('git', args, { cwd: real, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }).stdout;
const C = 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED';
const head = git(['rev-parse', '--short', 'HEAD']).trim();
const files = git(['ls-files', '-z']).split('\0').filter(Boolean);
const attrs = spawnSync('git', ['check-attr', '-z', '--stdin', 'merge'], { cwd: real, encoding: 'utf8', input: files.join('\0') + '\0' }).stdout.split('\0');
// the real repo has no merge attributes yet, so apply the DRAFTED patterns' four kinds by regex (same as attributes-check.mjs)
const kinds = [/^shared\/current-state\/current-state\.md$/, /^shared\/projects\/helm\/\d{4}\/check-in-logs\/\d{4}\.[^/]*-check-in-log\.md$/, /^shared\/projects\/helm\/\d{4}\/check-in-logs\/evidence\/[^/]*-check-in-log-evidence\.md$/, /^shared\/projects\/helm\/\d{4}\/justin-time\/\d{4}\.[^/]*-justin-time\.md$/];
const ledgers = files.filter((f) => kinds.some((k) => k.test(f)));
console.log(`# qca2-b2-probe  ${new Date().toISOString()}  real repo ${real} HEAD ${head}; ${ledgers.length} ledgers (attributes in repo: ${attrs.filter((x) => x === 'appendonly').length})`);

let pairs = 0, accepted = 0;
const examples = [];
for (const f of ledgers) {
  const text = git(['show', `HEAD:${f}`]).replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const end = lines.findIndex((l) => l.includes(C)); // stop at the canary
  const body = lines.slice(0, end < 0 ? lines.length : end);
  for (let i = 0; i + 1 < body.length; i++) {
    const e1 = body[i], e2 = body[i + 1];
    if (!e1.trim() || !e2.trim() || e1 === e2) continue;
    pairs++;
    const before = [...body.slice(0, i), e1, C, ''].join('\n');   // HEAD: ends with the other machine's entry E1
    const after = [...body.slice(0, i), e2, C, ''].join('\n');    // the stale write: E1 gone, the writer's E2 in its place
    const g = checkGrows(before, after);
    if (g.ok) { accepted++; if (examples.length < 25) examples.push({ f, i: i + 1, e1, e2 }); }
  }
}
console.log(`1. real-entry B2 simulation: ${pairs} neighbouring distinct non-blank line pairs; ${accepted} would be ACCEPTED as a correction (a lost entry) = ${(100 * accepted / pairs).toFixed(2)}%`);
for (const x of examples) console.log(`   ${x.f}:${x.i}\n     lost:   ${JSON.stringify(x.e1.slice(0, 140))}\n     writer: ${JSON.stringify(x.e2.slice(0, 140))}`);

const doc = (...xs) => xs.map((x) => `${x}\n`).join('');
const show = (label, a, b, expectOk) => { const g = checkGrows(a, b); console.log(`2. ${g.ok === expectOk ? 'AS PREDICTED' : 'NOT AS PREDICTED'}: ${label} -> ${g.ok ? 'ACCEPTED' : 'REFUSED'} (${g.reason})`); };
show('the other machine corrected "- [ ] T-209" to "- [x] T-209"; a stale write puts "- [ ]" back and appends its own entry (the correction is lost)',
  doc('# L', '- [x] T-209', C), doc('# L', '- [ ] T-209', '- desktop entry', C), true);
show('a stale write puts back a shell-eaten amount the other machine had fixed ("$1,012" -> ",012")',
  doc('# L', '- paid $1,012', C), doc('# L', '- paid ,012', C), true);
show('the other machine\'s entry "- 14:30 laptop note" is lost under the writer\'s "- 14:30 laptop note, plus the desktop\'s own words" (prefix extension)',
  doc('# L', '- 14:30 laptop note', C), doc('# L', '- 14:30 laptop note, plus the desktop\'s own words', C), true);
show('a near-duplicate short entry: "- no update (laptop)" lost under "- no update (desktop)"? (more than 3 chars differ)',
  doc('# L', '- no update (laptop)', C), doc('# L', '- no update (desktop)', C), false);
show('HONEST: insert a blank line above an entry AND fix a typo in it (old [x, "", y] -> ["", "x!", "", y])',
  doc('x', '', 'y', C), doc('', 'x!', '', 'y', C), true);
console.log(`   resembles("- LAPTOP entry line 1", "- DESKTOP entry line 1") = ${resembles('- LAPTOP entry line 1', '- DESKTOP entry line 1')}`);
console.log('# done');

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
