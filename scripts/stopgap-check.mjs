#!/usr/bin/env node
// stopgap-check.mjs — the mechanical checks of the stopgap-loads protocol.
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// Written 2026-12-09 by Captain Lucas Orch Rewrite 12.09-1 for
// 2026.12.09-stopgap-loads-DRAFT.md (same lane folder), §4 check 1.
// Each command was proven the same day against good cases and against
// bad cases that must FAIL (the lane Log records the runs).
//
// USAGE (run from the evryn-team-workspace root):
//   node <this> launch <start line> <brief>
//     Every mechanical check in one run, against the brief's header template:
//       1. the brief's "Coverage:" line names a commit, and no range in it
//          ends on its file's canary line at that commit;
//       2. each tail cut in the start line ("Cut N, under stopgap-loads.md.
//          <file>: read ONLY lines 1–M (... marker line "<marker>")") names
//          the protocol, and line M of <file> today is that marker;
//       3. every "Cut N" in the start line names stopgap-loads.md;
//       4. no tail-cut file has had a line removed or changed since the
//          coverage commit (a rebuild ends that file's stopgap: load it whole);
//       5. a refresh ("Carries: <path>") carries that brief word for word;
//       6. the brief holds at most five "## Appended" refresh sections.
//     A middle cut (not "lines 1–M") skips 2 and 4 and is NOTEd: the seat
//     reads its diff instead (protocol §5).
//   node <this> rewrite <coverage-commit> <cut-file> [<cut-file> ...]
//     Check 4 alone.
//   node <this> verbatim <previous-brief> <refresh>
//     Check 5 alone.
//
// Exit code 0 when every check PASSes, 1 on any FAIL, 2 on a usage error.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const [, , cmd, ...args] = process.argv;
let failed = false;
const out = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}: ${msg}`); if (!ok) failed = true; return ok; };
const note = msg => console.log(`NOTE: ${msg}`);
const read = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const CHAIN_CEILING = 5;

function removedSince(commit, file) {
  let diff;
  try { diff = execFileSync('git', ['diff', commit, '--', file], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch { out(false, `${file}: coverage commit ${commit} not found in this repo`); return -1; }
  return diff.split('\n').filter(l => /^-([^-]|$)/.test(l) && !l.startsWith('--- ')).length;
}
function carriesVerbatim(prevPath, refreshText) {
  const prev = read(prevPath).split('\n')
    .filter(l => !/^Truncation canary — DO NOT REMOVE: FULL FILE LOADED/.test(l)).join('\n').trim();
  return refreshText.includes(prev);
}

if (cmd === 'launch' && args.length === 2) {
  const [startPath, briefPath] = args;
  const start = read(startPath);
  const brief = read(briefPath);

  // 1. coverage commit
  const cov = brief.match(/^> Coverage:.*?as of commit ([0-9a-f]{7,40})\b/m);
  out(!!cov, cov ? `brief's coverage line names commit ${cov[1]}` : `brief has no "> Coverage: ... as of commit <hash>" line`);

  // 1b. no coverage range ends on its file's canary line (the first new entry lands there)
  if (cov) {
    const covLine = brief.match(/^> Coverage:.*$/m)[0];
    for (const [, rawF, , b] of covLine.matchAll(/(\S+?) lines (\d+)[–-](\d+)/g)) {
      const f = rawF.replace(/[`*]/g, '');
      if (!/\.md$/.test(f)) { note(`${f}: not a .md file; canary check skipped`); continue; }
      let lineB = '';
      try { lineB = execFileSync('git', ['show', `${cov[1]}:${f}`], { encoding: 'utf8', maxBuffer: 1 << 28 }).replace(/\r\n/g, '\n').split('\n')[Number(b) - 1] ?? ''; }
      catch { out(false, `${f} not found at ${cov[1]}`); continue; }
      const onCanary = /^Truncation canary/.test(lineB);
      out(!onCanary, `${f} coverage ends at line ${b}${onCanary ? ', the canary line itself: end it one line above, or the first new entry is skipped' : ', above the canary'}`);
    }
  }

  // 3. every "Cut N" names the protocol
  const cutMentions = [...start.matchAll(/\bCut \d+[.,][^\n]*/g)].map(m => m[0]);
  if (cutMentions.length === 0) out(false, 'start line has no "Cut N" line, so this is not a stopgap start line');
  for (const c of cutMentions) {
    out(/^Cut \d+, under stopgap-loads\.md\./.test(c), `"${c.slice(0, 60)}…" ${/under stopgap-loads\.md/.test(c) ? 'names' : 'does NOT name'} stopgap-loads.md`);
  }

  // 2 and 4. each tail cut: marker at line M today; no rewrite since coverage
  const tailRe = /Cut \d+, under stopgap-loads\.md\. (\S+?): read ONLY lines 1[–-](\d+) \([^)]*marker line "([^"]+)"\)/g;
  const tails = [...start.matchAll(tailRe)];
  const tailShaped = cutMentions.filter(c => /read ONLY lines 1[–-]\d+/.test(c)).length;
  if (tailShaped !== tails.length) out(false, `${tailShaped - tails.length} tail cut(s) don't follow the template (Cut N, under stopgap-loads.md. <file>: read ONLY lines 1–M (<part>, through its marker line "<marker>")), so their marker and rebuild checks can't run`);
  for (const [, rawFile, m, marker] of tails) {
    const file = rawFile.replace(/`/g, '');
    if (!fs.existsSync(file)) { out(false, `${file} does not exist (run from the team workspace root)`); continue; }
    const lines = read(file).split('\n');
    const at = lines[Number(m) - 1] ?? '';
    out(at.trim() === marker.trim(), `${file} line ${m} ${at.trim() === marker.trim() ? 'is' : 'is NOT'} the marker "${marker}"${at.trim() === marker.trim() ? '' : ` (it reads "${at.slice(0, 60)}"; re-derive with grep -n)`}`);
    if (cov) {
      const n = removedSince(cov[1], file);
      if (n >= 0) out(n === 0, `${file}: ${n} line(s) removed or changed since ${cov[1]}${n ? ' (rebuilt or edited: its stopgap has ended, load it whole)' : ''}`);
    }
  }
  const middle = cutMentions.filter(c => !/read ONLY lines 1[–-]\d+/.test(c));
  for (const c of middle) note(`middle cut, marker and rebuild checks skipped; the seat reads its diff (§5): "${c.slice(0, 60)}…"`);

  // 5. refresh carries its predecessor
  const carries = brief.match(/^> Carries: (.+)$/m);
  if (!carries) out(false, 'brief has no "> Carries:" line (a first brief writes "Carries: none")');
  else if (/^none\b/i.test(carries[1].trim())) note('first brief ("Carries: none"); verbatim check not applicable');
  else {
    const prevPath = carries[1].replace(/`/g, '').trim().replace(/,.*$/, '').trim();
    if (!fs.existsSync(prevPath)) out(false, `previous brief "${prevPath}" not found`);
    else out(carriesVerbatim(prevPath, brief), `refresh ${carriesVerbatim(prevPath, brief) ? 'carries' : 'does NOT carry'} ${prevPath} word for word`);
  }

  // 6. chain within its ceiling
  const appended = (brief.match(/^## Appended /gm) || []).length;
  out(appended <= CHAIN_CEILING, `${appended} refresh section(s); ceiling ${CHAIN_CEILING}${appended > CHAIN_CEILING ? ': write the next brief from scratch' : ''}`);

  console.log(failed ? 'RESULT: FAIL — hold the launch; send it back to its builder' : 'RESULT: PASS — now the eye checks (§4 check 2)');
  process.exit(failed ? 1 : 0);
} else if (cmd === 'rewrite' && args.length >= 2) {
  const [commit, ...files] = args;
  for (const f of files) { const n = removedSince(commit, f); if (n >= 0) out(n === 0, `${f}: ${n} line(s) removed or changed since ${commit}`); }
  process.exit(failed ? 1 : 0);
} else if (cmd === 'verbatim' && args.length === 2) {
  const ok = carriesVerbatim(args[0], read(args[1]));
  out(ok, `${args[1]} ${ok ? 'carries' : 'does NOT carry'} ${args[0]} verbatim`);
  process.exit(failed ? 1 : 0);
} else {
  console.error('usage: stopgap-check.mjs launch <start line> <brief> | rewrite <commit> <file>... | verbatim <previous> <refresh>');
  process.exit(2);
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
