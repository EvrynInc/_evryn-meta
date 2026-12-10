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
//   node <this> spans <transcript.jsonl | session id> <start line> <brief> [--from <ISO>] [--until <ISO> | --all]
//     §4 check 3, after the load: from the seat's own transcript, for each
//     tail cut in the start line, prints every line of <file> the seat's
//     Read calls returned, then PASS or FAIL on three facts:
//       a. every line of the kept range 1..M was read, and line M as read
//          is the marker the start line quotes (so it read the same file);
//       b. every line from the brief's coverage end B+1 to the canary was
//          read (the canary is the highest line > B, AS THE SEAT READ IT,
//          that starts "Truncation canary"; so a file that grew after the
//          load is judged against what the seat saw, not today's disk);
//       c. no line inside the brief's coverage range A..B was read.
//     Then it scans every other tool result in the trip (Bash, Grep, Reads
//     of other paths, saved-output files) for whole summarized lines, and
//     prints each hit as FLAG, with the call that carried it. A FLAG is not
//     a FAIL: a grep for a word can print one summarized line (§5 warns
//     about exactly this), while a `sed -n A,Bp` prints the range; only a
//     reader can tell which. Read every FLAG's call before you pass the load.
//     The trip: from the human or peer message that names the start line's
//     file (else the seat's first tool call) to the next human or peer
//     message after its first tool call (the verification, normally). The
//     run prints the bounds it used; --from, --until and --all override them.
//     A bare session id is looked up under ~/.claude/projects/*/.
//     What it can't see (say so when you rely on it):
//       - anything the harness injects rather than a tool returns: team
//         CLAUDE.md, an --agent seat's definition, and its auto-loaded
//         MEMORY.md up to the harness's cut (for a Lucas --agent seat that
//         cut falls inside Recent Notes, so it holds summarized lines no
//         Read put there);
//       - summarized lines under 40 characters, or carried only in part
//         (a Bash `cut -c` or a wrapped print shorter than the line's first
//         120 characters): the FLAG scan matches whole lines only, so a
//         FLAG's count understates a range read (a `sed -n 310,400p` of
//         current-state flagged 35 of its 91 lines);
//       - reads by the seat's subagents (their own transcripts) and lines the
//         brief itself quotes (Reads of the brief are skipped, on purpose);
//       - middle cuts: NOTEd and skipped, as in `launch`.
//     Controlled 2026-12-10 by Captain Lucas Spans Script 12.10-1 on the
//     light VP start line and brief (VP Lucas 12.10-2's): PASS with one FLAG
//     on VP Lucas 12.10-2 (654a0028); FAIL on VP Lucas 12.10-1 (43184d09),
//     which read both cut files whole; and on synthetic transcripts that
//     must FAIL (a kept range read short, a canary never read, a gap in the
//     tail, a wrong marker, one summarized line read) or FLAG (a Bash
//     `sed -n` of the range). The lane Log records the runs.
//
// Exit code 0 when every check PASSes, 1 on any FAIL, 2 on a usage error,
// 3 when `spans` PASSes with FLAGs to read by eye.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , cmd, ...args] = process.argv;
let failed = false;
const out = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}: ${msg}`); if (!ok) failed = true; return ok; };
const note = msg => console.log(`NOTE: ${msg}`);
const read = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const CHAIN_CEILING = 5;
// A tail cut as the start-line template writes it (protocol §5); `launch` and `spans` share it.
const TAIL_RE = /Cut \d+, under stopgap-loads\.md\. (\S+?): read ONLY lines 1[–-](\d+) \([^)]*marker line "([^"]+)"\)/g;
const COVERAGE_RANGE_RE = /(\S+?) lines (\d+)[–-](\d+)/g;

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
    for (const [, rawF, , b] of covLine.matchAll(COVERAGE_RANGE_RE)) {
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
  const tails = [...start.matchAll(TAIL_RE)];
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
} else if (cmd === 'spans' && args.length >= 3) {
  const [tArg, startPath, briefPath, ...rest] = args;
  const opt = { all: rest.includes('--all') };
  let badFlag = rest.some(a => a.startsWith('--') && !['--from', '--until', '--all'].includes(a));
  for (const k of ['--from', '--until']) { const i = rest.indexOf(k); if (i >= 0) { const v = rest[i + 1]; if (!v || v.startsWith('--')) badFlag = true; else opt[k.slice(2)] = v; } }
  if (badFlag || (opt.until && opt.all)) {
    console.error('spans: --from and --until each take an ISO time; --until and --all exclude each other'); process.exit(2);
  }
  // Resolve the transcript: a path, or a bare session id under ~/.claude/projects/*/.
  let tPath = fs.existsSync(tArg) ? tArg : null;
  if (!tPath) {
    const id = path.basename(tArg).replace(/\.jsonl$/, ''); const root = path.join(os.homedir(), '.claude', 'projects');
    for (const d of fs.existsSync(root) ? fs.readdirSync(root) : []) { const p = path.join(root, d, `${id}.jsonl`); if (fs.existsSync(p)) { tPath = p; break; } }
  }
  if (!tPath) { console.error(`spans: transcript "${tArg}" not found (a path, or a session id under ~/.claude/projects/*/)`); process.exit(2); }
  const start = read(startPath);
  const brief = read(briefPath);
  const norm = p => (p || '').replace(/\\/g, '/').toLowerCase();
  const textOf = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(x => x.text || '').join('\n') : '';

  // 1. The transcript, in record order. A tool call counts once, at its first record.
  const recs = [];
  for (const ln of fs.readFileSync(tPath, 'utf8').split('\n')) { if (!ln.trim()) continue; try { recs.push(JSON.parse(ln)); } catch { /* partial line */ } }
  const isInput = o => {
    const kind = o.origin?.kind ?? o.attachment?.origin?.kind;
    if (o.type === 'attachment') return o.attachment?.type === 'queued_command' && kind === 'human';
    if (o.type !== 'user') return false;
    const c = o.message?.content;
    if (Array.isArray(c) && c.some(b => b.type === 'tool_result')) return false;
    return kind === 'human' || kind === 'peer';
  };
  const hasToolUse = o => Array.isArray(o.message?.content) && o.message.content.some(b => b.type === 'tool_use');
  // Transcripts stamp UTC ("…Z"); --from and --until may carry an offset ("-0800"), so compare instants, never strings.
  const when = s => { const v = Date.parse(String(s).replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); if (Number.isNaN(v)) { console.error(`spans: can't read "${s}" as a time`); process.exit(2); } return v; };
  let lastTs = '';
  const ts = recs.map(o => (lastTs = o.timestamp || lastTs));
  const startBase = path.basename(startPath);
  let from = 0, how = 'the first record';
  if (opt.from) { const f = when(opt.from); from = ts.findIndex(t => t && Date.parse(t) >= f); how = `--from ${opt.from}`; if (from < 0) from = recs.length; }
  else {
    const named = recs.findIndex(o => isInput(o) && JSON.stringify(o).includes(startBase));
    if (named >= 0) { from = named; how = `the message naming ${startBase}`; }
    else { const ft = recs.findIndex(hasToolUse); if (ft >= 0) { from = ft; how = `the seat's first tool call (no message names ${startBase})`; } }
  }
  let to = recs.length, why = 'the end of the transcript';
  if (opt.until) { const lim = when(opt.until); const u = ts.findIndex((t, i) => i >= from && t && Date.parse(t) > lim); if (u >= 0) to = u; why = `--until ${opt.until}`; }
  else if (!opt.all) {
    const firstTool = recs.findIndex((o, i) => i >= from && hasToolUse(o));
    const nextIn = firstTool < 0 ? -1 : recs.findIndex((o, i) => i > firstTool && isInput(o));
    if (nextIn >= 0) { to = nextIn; why = `the next human or peer message (${(textOf(recs[nextIn].message?.content) || JSON.stringify(recs[nextIn].attachment || {})).replace(/\s+/g, ' ').slice(0, 70)}…)`; }
  } else why = '--all';
  console.log(`TRIP: transcript records ${from + 1}–${to} (${ts[from] || '?'} to ${ts[Math.max(from, to - 1)] || '?'}); from ${how}; ends before ${why}`);

  const uses = new Map(), results = new Map();
  recs.forEach((o, i) => {
    const c = o.message?.content; if (!Array.isArray(c)) return;
    for (const b of c) {
      if (b.type === 'tool_use' && !uses.has(b.id)) uses.set(b.id, { i, name: b.name, input: b.input || {} });
      if (b.type === 'tool_result' && !results.has(b.tool_use_id)) results.set(b.tool_use_id, { err: !!b.is_error, text: textOf(b.content).replace(/\r/g, '') });
    }
  });
  const trip = [...uses.entries()].filter(([, u]) => u.i >= from && u.i < to);

  // 2. Every line each Read returned, by path, with its text as the seat saw it.
  const readLines = new Map();
  for (const [id, u] of trip) {
    const r = results.get(id); if (u.name !== 'Read' || !r || r.err) continue;
    const m = readLines.get(norm(u.input.file_path)) || new Map();
    for (const [, n, t] of r.text.matchAll(/^\s*(\d+)\t(.*)$/gm)) if (!m.has(+n)) m.set(+n, t);
    readLines.set(norm(u.input.file_path), m);
  }
  const matchesFile = (p, f) => { const a = norm(p), b = norm(f).replace(/^\.\//, ''); return a === b || a.endsWith('/' + b); };
  const seenFor = f => { const all = new Map(); for (const [p, m] of readLines) if (matchesFile(p, f)) for (const [n, t] of m) if (!all.has(n)) all.set(n, t); return all; };
  const spanStr = nums => { const a = [...nums].sort((x, y) => x - y), o = []; let s = null, p = null; for (const n of a) { if (s === null) { s = p = n; continue; } if (n === p + 1) { p = n; continue; } o.push(s === p ? `${s}` : `${s}-${p}`); s = p = n; } if (s !== null) o.push(s === p ? `${s}` : `${s}-${p}`); return o.join(',') || 'none'; };
  const missing = (seen, a, b) => { const m = []; for (let i = a; i <= b; i++) if (!seen.has(i)) m.push(i); return m; };

  // 3. The cuts, against the brief's coverage ranges.
  const cov = brief.match(/^> Coverage:.*?as of commit ([0-9a-f]{7,40})\b/m);
  const covLine = (brief.match(/^> Coverage:.*$/m) || [''])[0];
  const ranges = [...covLine.matchAll(COVERAGE_RANGE_RE)].map(([, f, a, b]) => ({ f: f.replace(/[`*]/g, ''), a: +a, b: +b }));
  if (!cov) out(false, `brief has no "> Coverage: ... as of commit <hash>" line, so the summarized ranges can't be pinned`);
  const cutMentions = [...start.matchAll(/\bCut \d+[.,][^\n]*/g)].map(m => m[0]);
  const tails = [...start.matchAll(TAIL_RE)];
  if (tails.length === 0) out(false, 'start line has no tail cut in the template shape (Cut N, under stopgap-loads.md. <file>: read ONLY lines 1–M (... marker line "<marker>")); nothing to check');
  for (const c of cutMentions.filter(c => !/read ONLY lines 1[–-]\d+/.test(c))) note(`middle cut, skipped (the seat reads its diff, §5): "${c.slice(0, 60)}…"`);
  const scans = [];
  for (const [, rawFile, mStr, marker] of tails) {
    const file = rawFile.replace(/`/g, ''), M = +mStr;
    const r = ranges.find(x => matchesFile(x.f, file));
    if (!r) { out(false, `${file}: the brief's coverage line names no range for it`); continue; }
    if (r.a !== M + 1) note(`${file}: kept range ends at ${M} but coverage starts at ${r.a}; lines ${M + 1}–${r.a - 1} are neither kept nor summarized`);
    const seen = seenFor(file);
    console.log(`${file}: read lines [${spanStr(seen.keys())}]; kept 1–${M}, summarized ${r.a}–${r.b}, tail ${r.b + 1}–canary`);
    const mk = missing(seen, 1, M);
    out(mk.length === 0, `${file} kept range 1–${M}: ${mk.length ? `${mk.length} line(s) not read [${spanStr(mk)}]` : 'every line read'}`);
    if (seen.has(M)) out(seen.get(M).trim() === marker.trim(), `${file} line ${M} as read ${seen.get(M).trim() === marker.trim() ? 'is' : 'is NOT'} the marker "${marker}"${seen.get(M).trim() === marker.trim() ? '' : ` (it read "${seen.get(M).slice(0, 60)}")`}`);
    const inside = []; for (const n of seen.keys()) if (n >= r.a && n <= r.b) inside.push(n);
    out(inside.length === 0, `${file} summarized range ${r.a}–${r.b}: ${inside.length ? `${inside.length} line(s) READ [${spanStr(inside)}]: an over-load` : 'nothing read'}`);
    const canary = Math.max(-1, ...[...seen].filter(([n, t]) => n > r.b && /^Truncation canary/.test(t)).map(([n]) => n));
    if (canary < 0) out(false, `${file} tail ${r.b + 1}–canary: the canary was never read (no line past ${r.b} that starts "Truncation canary")`);
    else { const mt = missing(seen, r.b + 1, canary); out(mt.length === 0, `${file} tail ${r.b + 1}–${canary} (the canary as read): ${mt.length ? `${mt.length} line(s) not read [${spanStr(mt)}]` : 'every line read'}`); }
    // The summarized lines, at the coverage commit (stable even after the file grows or is rebuilt), for the FLAG scan.
    let lines;
    try { lines = execFileSync('git', ['show', `${cov[1]}:${file}`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n').split('\n'); }
    catch { note(`${file}: can't read it at ${cov ? cov[1] : '(no commit)'}; FLAG scan uses the file on disk`); lines = read(file).split('\n'); }
    const allowed = new Set([...lines.slice(0, r.a - 1), ...lines.slice(r.b), ...[...seen].filter(([n]) => n < r.a || n > r.b).map(([, t]) => t)].map(t => t.trim()));
    const needles = new Map();
    for (let n = r.a; n <= r.b; n++) { const t = (lines[n - 1] || '').trim(); if (t.length >= 40 && !allowed.has(t)) { const k = t.slice(0, 120); needles.set(k, [...(needles.get(k) || []), n]); } }
    scans.push({ file, needles });
  }

  // 4. FLAG: any other tool result in the trip that carries a whole summarized line.
  let flags = 0;
  for (const [id, u] of trip) {
    const r = results.get(id); if (!r || !r.text) continue;
    if (u.name === 'Read' && (tails.some(([, f]) => matchesFile(u.input.file_path, f.replace(/`/g, ''))) || matchesFile(u.input.file_path, briefPath))) continue;
    for (const { file, needles } of scans) {
      const hit = []; for (const [k, ns] of needles) if (r.text.includes(k)) hit.push(...ns);
      if (hit.length) { flags++; console.log(`FLAG: ${u.name} (${(u.input.command || u.input.file_path || u.input.pattern || '').replace(/\s+/g, ' ').slice(0, 90)}) carried ${hit.length} summarized line(s) of ${file} [${spanStr(hit)}]: read the call; one stray hit from a search differs from a read of the range`); }
    }
  }
  console.log(failed ? 'RESULT: FAIL — the seat did not read exactly its kept ranges' : flags ? `RESULT: PASS with ${flags} FLAG(s) — read each FLAG's call before you pass the load` : 'RESULT: PASS — kept ranges and tails read, nothing summarized read');
  process.exit(failed ? 1 : flags ? 3 : 0);
} else {
  console.error('usage: stopgap-check.mjs launch <start line> <brief> | rewrite <commit> <file>... | verbatim <previous> <refresh> | spans <transcript|session id> <start line> <brief> [--from <ISO>] [--until <ISO> | --all]');
  process.exit(2);
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
