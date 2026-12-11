// Builds QC-F2's load trip (trip 1 of 2): a fresh QC reviewing the T-105 piece-1 fix round, 280c979..e80ffe7
// on soren/crisis-footer (evryn-backend-crisisfooter). Built from the orchestration protocol's verbatim blocks
// (<identity> DC/QC/OC, <mandatory_load>, <receipts>), each sliced by its exact tag line and asserted to occur once;
// only the brackets are filled, plus a #cascade-override line placed before <identity>, as in QC-F's trip of record
// (2026.12.03-accf3-qc1-load-trip.md).
// Written 2026-12-10 by AC-CF7, from AC-CF5's 2026.12.10-accf5-build-fixdc-load-trip.mjs (same block/fill/check
// machinery). Run from anywhere: node <this file> [1|2|3]   (default 3)
//   row 1 = QC-F's signed list (Captain 12.02 5, 2026-12-03 07:33) carried forward, plus what the fix round
//           changed or newly reaches by the regenerated map at e80ffe7 (new suite; src/index.ts imports poll.ts)
//   row 2 = the six files Captain 12.10-4's work trip names (the refusal's production test and the harness)
//   row 3 = AC-CF7's additions, each with its reason below, for the Captain to check
// Prints the size table and the checks; writes the trip to docs/sessions/crew/2026.12.10-qcf2-load-trip.md.
// Line counts and bytes are re-measured from disk on every run.
import fs from 'node:fs';
import path from 'node:path';
const CODE = 'C:/Users/jbmcg/Evryn/Code';
const OUTDIR = path.join(CODE, '_evryn-meta-crisisfooter/docs/sessions/crew');
const raw = (p) => fs.readFileSync(path.join(CODE, p), 'utf8');
const lines = (p) => raw(p).split(/\r?\n/);
const nLines = (p) => { const L = lines(p); return L.length - (L.at(-1) === '' ? 1 : 0); };
const hasCanary = (p) => { const L = lines(p).filter((l) => l.trim() !== ''); return /FULL FILE LOADED/.test(L.at(-1) || ''); };

const core = lines('_evryn-meta/docs/protocols/ac-orchestration-protocol.md');
const block = (arr, tag) => {
  const open = arr.reduce((a, l, i) => (l === `<${tag}>` ? a.concat(i) : a), []);
  const close = arr.reduce((a, l, i) => (l === `</${tag}>` ? a.concat(i) : a), []);
  if (open.length !== 1 || close.length !== 1 || close[0] < open[0]) throw new Error(`${tag}: open ${open.length}, close ${close.length}`);
  return arr.slice(open[0], close[0] + 1).join('\n');
};
const fill = (s, from, to) => {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`bracket found ${n} times: ${from.slice(0, 60)}`);
  return s.replace(from, to);
};
let identity = block(core, 'identity');
let mand = block(core, 'mandatory_load');
const receipts = block(core, 'receipts');
identity = fill(identity, 'You are a [DC/QC/OC] spun', 'You are a QC spun');
identity = fill(identity, '[_evryn-meta/.claude/agents/dc.md | _evryn-meta/.claude/agents/qc.md | _evryn-meta/.claude/agents/oc.md]', '_evryn-meta/.claude/agents/qc.md');
mand = fill(mand, 'Load [your Startup Context Cascade — the section by exactly that name in your operating manual (the file named in <identity>, above) | your Light Startup Context Cascade — the section by exactly that name in your operating manual | your Full Startup Context Cascade — the section by exactly that name in your operating manual | the files listed below, which together make up your startup context]', 'Load the files listed below, which together make up your startup context');
mand = fill(mand, 'is not [DC | QC | OC | AC | Soren | Mira | …]', 'is not QC');

const BE = 'evryn-backend-crisisfooter';
const MIRA = 'evryn-team-workspace/shared/projects/product/2026/2026.11.17-evryn-first-conversation-readiness';
const ID = 'Evryn\'s identity file (runtime: it programs her behavior)';
// [path, what it IS (never what it is for), row]
const full = [
  // row 1: QC-F's signed list, carried forward
  ['_evryn-meta/.claude/agents/qc.md', 'your operating manual', 1],
  [`${BE}/docs/dc-to-ac.md`, 'the DC-to-AC note file for this repo', 1],
  ['_evryn-meta/docs/hub/roadmap.md', 'the Hub', 1],
  [`${BE}/docs/ARCHITECTURE.md`, 'the product architecture of record', 1],
  [`${BE}/docs/operator-guide.md`, 'the operator guide: how Justin runs Evryn day to day', 1],
  ['_evryn-meta/docs/decisions/047-v0.2-security-bulkheads.md', 'ADR-047', 1],
  ...[
    'identity/core.md', 'identity/activities/gatekeeper-onboarding.md', 'identity/activities/onboarding.md',
    'identity/activities/reflection.md', 'identity/activities/triage.md', 'identity/internal-reference/declining.md',
    'identity/internal-reference/feedback-guidance.md', 'identity/internal-reference/trust-arc-scripts.md',
    'identity/public-knowledge/company-context.md', 'identity/situations/gatekeeper.md', 'identity/situations/operator.md',
  ].map((p) => [`${BE}/${p}`, ID, 1]),
  [`${BE}/src/email/footer.ts`, 'runtime source', 1],
  [`${BE}/src/email/client.ts`, 'runtime source', 1],
  [`${BE}/src/approval/flow.ts`, 'runtime source', 1],
  [`${BE}/src/email/poll.ts`, 'runtime source', 1],
  [`${BE}/src/email/detect.ts`, 'runtime source', 1],
  [`${BE}/src/email/process.ts`, 'runtime source', 1],
  [`${BE}/src/notify/slack.ts`, 'runtime source', 1],
  [`${BE}/src/triage/classify.ts`, 'runtime source', 1],
  [`${BE}/src/index.ts`, 'runtime source: the entry point', 1], // NEW: imports poll.ts by value (map at e80ffe7)
  [`${BE}/docs/atlas/02-email-ingest.md`, 'Code Atlas section 02', 1],
  [`${BE}/docs/atlas/05-approval-and-notify.md`, 'Code Atlas section 05', 1],
  [`${BE}/docs/dependency-map.md`, 'the machine-generated dependency map', 1],
  [`${MIRA}/2026.11.20-combined-change-manifest.md`, 'Mira\'s combined-change manifest for Evryn\'s identity files', 1],
  [`${MIRA}/2026.11.20-w1-proposed-crisis-protocol-v4.md`, 'Mira\'s proposed crisis protocol', 1],
  [`${MIRA}/2026.12.02-combined-change-v5/2026.12.02-v5-delta.md`, 'Mira\'s version-5 change note', 1],
  ['_evryn-meta/docs/protocols/ac-writing-protocol.md', 'the writing protocol', 1],
  [`${BE}/tests/test-ai-footer.ts`, 'a test suite', 1],
  [`${BE}/tests/test-footer-send.ts`, 'a test suite', 1],
  [`${BE}/tests/test-footer-structural.ts`, 'a test suite', 1],
  [`${BE}/tests/test-footer-production-refusal.ts`, 'a test suite', 1], // NEW: added at 5e74dc2
  [`${BE}/tests/fixtures/manifest-5c-ai-footer.txt`, 'a test fixture', 1],
  [`${BE}/tests/test-send-transport.ts`, 'a test suite', 1],
  [`${BE}/tests/test-send-allowlist.ts`, 'a test suite', 1],
  [`${BE}/tests/test-sendemail-provenance.ts`, 'a test suite', 1],
  // row 2: named by Captain 12.10-4's work trip, step 3
  [`${BE}/src/db/env-guard.ts`, 'runtime source', 2],
  [`${BE}/src/config.ts`, 'runtime source: the environment contract', 2],
  [`${BE}/scripts/run-tests.ts`, 'the test runner', 2],
  [`${BE}/tests/env-seed.ts`, 'a shared test helper that seeds the test environment', 2],
  [`${BE}/tests/env-bootstrap.ts`, 'a shared test helper that sets the test environment', 2],
  [`${BE}/package.json`, 'the package manifest', 2],
  // row 3: AC-CF7's additions (reasons in the Log entry; each also below)
  [`${BE}/src/notify/emergency.ts`, 'runtime source', 3], // client.ts now value-imports it (map at e80ffe7); the signed stop rule's must-answer turns on what its callers send
  [`${BE}/tsconfig.json`, 'the TypeScript build config', 3], // the type-aware structural suite builds a ts.Program from it
  [`${BE}/tsconfig.tests.json`, 'the TypeScript test config', 3], // npm run typecheck runs it
  [`${BE}/tests/test-review-send-format.ts`, 'a test suite', 3], // the fourth send-path suite, on DC-F2's ruled list (15:56)
  ['_evryn-meta/docs/hub/technical-vision.md', 'the technical-vision spoke', 3], // QC-F's list cut it; the Admiral's 19:06 signature grounds its must-answer in its "Third-party AI risk"
];
// Option S (AC-CF7's recommendation, default): two whole-file reads become slices, on the protocol's bar.
//   ARCHITECTURE.md -> the sections governing the code under review (qc.md NON-NEGOTIABLE item 1: "at minimum every
//   section that governs the code under review"); technical-vision -> its Privacy & Security Architecture section.
//   Run with "full" as the 2nd argument to build the whole-file variant instead.
const ARCH = `${BE}/docs/ARCHITECTURE.md`;
const TV = '_evryn-meta/docs/hub/technical-vision.md';
const SLICES = {
  [ARCH]: { ranges: [[1, 45], [636, 692], [1124, 1286], [1361, 1383]], what: 'the product architecture of record: its header and Required Context; message recording, the Approval Gate (The Publisher) and Connection Lifecycle; Security (incl. the Outbound Approval Gate and the Bulkhead Layers); Monitoring & Silent-Death Safety (M1) and the `/health` contract; Related Documents to the canary',
    expect: [[19, /^## Required Context/], [638, /^\*\*Message recording:\*\*/], [664, /^### Approval Gate/], [1126, /^## Security/], [1224, /^## Monitoring & Silent-Death Safety/], [1287, /^## System Diagram/], [1363, /^## Related Documents/]] },
  [TV]: { ranges: [[1, 11], [220, 278], [410, 412]], what: 'the technical-vision spoke: its header, and its Privacy & Security Architecture section, to the canary',
    expect: [[220, /^## Privacy & Security Architecture/], [280, /^## How Evryn Learns/]] },
};
const MODE = process.argv[3] === 'full' ? 'full' : 'S';
for (const [p, s] of Object.entries(SLICES)) {
  const L = lines(p);
  for (const [n, re] of s.expect) if (!re.test(L[n - 1])) throw new Error(`slice anchor ${p}:${n} does not match ${re}: ${(L[n - 1] || '').slice(0, 60)}`);
  if (!/FULL FILE LOADED/.test(L[s.ranges.at(-1)[1] - 1])) throw new Error(`slice of ${p} does not end on the canary`);
}
const sliceBytes = (p) => SLICES[p].ranges.reduce((a, [s, e]) => a + Buffer.byteLength(lines(p).slice(s - 1, e).join('\n') + '\n', 'utf8'), 0);

// Trip-2 reading (task-revealing; never on trip 1). Sized here so the total is honest.
const trip2 = [
  '_evryn-meta-crisisfooter/docs/sessions/crew/2026.12.03-qcf-piece1-review.md',
  '_evryn-meta-crisisfooter/docs/sessions/crew/2026.12.10-dcf2-fix-report.md',
  '_evryn-meta-crisisfooter/docs/sessions/crew/2026.12.10-dcf2-work-trip-task.md',
  '_evryn-meta-crisisfooter/docs/sessions/crew/2026.12.03-qcf-evidence/qc-mutations.mjs',
  'evryn-backend-cf-dcf2-sandbox/_dcf2-out/dcf2-mutations.mjs',
  'evryn-backend-cf-dcf2-sandbox/_dcf2-out/dcf2-mutation-results.md',
];

for (const p of [...full.map((f) => f[0]), ...trip2]) if (!fs.existsSync(path.join(CODE, p))) throw new Error('missing ' + p);
const dupes = full.map((f) => f[0]).filter((p, i, a) => a.indexOf(p) !== i);
if (dupes.length) throw new Error('duplicate list entries: ' + dupes.join(', '));

const wholeBytes = (p) => Buffer.byteLength(raw(p), 'utf8');
const bytes = (p) => (MODE === 'S' && SLICES[p] ? sliceBytes(p) : wholeBytes(p));
const sumRow = (r) => full.filter((f) => f[2] <= r).reduce((a, [p]) => a + bytes(p), 0);
const wholeRow = (r) => full.filter((f) => f[2] <= r).reduce((a, [p]) => a + wholeBytes(p), 0);
console.log(`MODE ${MODE}${MODE === 'S' ? ' (ARCHITECTURE + technical-vision sliced)' : ' (all whole files)'}; whole-file row<=3 for comparison: ${wholeRow(3).toLocaleString('en-US')} bytes -> ~${Math.round(wholeRow(3) / 2.47 / 1000 + 60)}K`);
const t2 = trip2.reduce((a, p) => a + bytes(p), 0);
const est = (b, extra = 0) => Math.round(b / 2.47 / 1000 + 60 + extra);
const fmt = (b) => b.toLocaleString('en-US');
for (const r of [1, 2, 3]) {
  const b = sumRow(r);
  console.log(`row<=${r}: files ${full.filter((f) => f[2] <= r).length}, bytes ${fmt(b)} -> load ~${est(b)}K (+40K trap: ~${est(b, 40)}K); +trip-2 reads ~${est(b + t2)}K (+40K: ~${est(b + t2, 40)}K)`);
}
console.log('trip-2 reads: bytes', fmt(t2), '~', Math.round(t2 / 2.47 / 1000) + 'K');
console.log('per-file bytes (largest 10):');
[...full].sort((a, b) => bytes(b[0]) - bytes(a[0])).slice(0, 10).forEach(([p, , r]) => console.log(`  ${fmt(bytes(p)).padStart(9)}  r${r}  ${p}`));
console.log('row 3 per file:');
full.filter((f) => f[2] === 3).forEach(([p]) => console.log(`  ${fmt(bytes(p)).padStart(9)} ~${Math.round(bytes(p) / 2.47 / 1000)}K  ${p}`));

const ROW = ['1', '2', '3'].includes(process.argv[2]) ? Number(process.argv[2]) : 3;
const listed = full.filter((f) => f[2] <= ROW);
const withC = listed.filter(([p]) => hasCanary(p));
const noC = listed.filter(([p]) => !hasCanary(p));
const fmtItem = ([p, what]) => (MODE === 'S' && SLICES[p])
  ? `- \`${p}\` lines ${SLICES[p].ranges.map(([s, e]) => `${s}–${e}`).join(', ').replace(/, ([^,]*)$/, ' and $1')} only (the last range ends on the bottom canary) — ${SLICES[p].what}`
  : hasCanary(p)
    ? `- \`${p}\` (full — ${nLines(p)} lines; read to the bottom canary) — ${what}`
    : `- \`${p}\` (full — ${nLines(p)} lines) — ${what}`;
const items = withC.map(fmtItem);
if (noC.length) {
  items.push(`- The ${noC.length} files below carry no canary by design; for those, 'full' means line 1 through the true final line, verified against the stated count.`);
  for (const f of noC) items.push(fmtItem(f));
}
const listText = items.join('\n') + '\n\nPaths are rooted at the shared parent folder that holds every Evryn repo as a sibling. Line counts were taken with `node` (lines in the file, a trailing newline not counted); they are a hypothesis — trust your own read to the canary and flag any difference.';
mand = fill(mand, '- [explicit file list — EVERY file, EACH with its line span (`(full — N lines)` for a whole file, or the exact lines for a slice); include the agent\'s own operating manual (list it here too, even though <identity> already told them to read it, so the list is complete and unambiguous), the full cascade, and any task-specific files]', listText);

// The override reason is AC-CF7's PROPOSAL; the Captain signs or rewrites it before anything is sent.
const override = '#cascade-override — **reason:** *"Admiral order 3 under Justin\'s Ballot 27.1 (a) sets this reviewer\'s runtime set (the files changed, their direct importers by the dependency map, every identity file), and Justin\'s 2026-08-18 ruling ends the full-runtime default, so `qc.md` Tier 1 #9\'s remaining `src/` files are waived, as for the previous reviewer on this branch (Captain 12.02 5, 2026-12-03). Two framing docs (the build-level current-state, BUILD-EVRYN-MVP) are cut as they were then: the first reads stale against the active sprint, and no claim in this review turns on v0.2 build order.' + (MODE === 'S' ? ' `ARCHITECTURE.md` is read at the sections governing the code under review, the floor `qc.md`\'s NON-NEGOTIABLE item 1 sets, and the technical-vision spoke at its Privacy & Security Architecture section, because the whole-file list projects ~727K at load (bytes ÷ 2.47 + 60K), within ~25K of the ~750K warning line before any work, and a reviewer who compacts mid-review produces junk.' : '') + '"* Load exactly the list below; skip the reconcile against your own cascade, and say in your receipts that you operated under `#cascade-override`.';

// What is sent to the QC is exactly the fenced body below, and nothing outside it.
const body = [override, '', identity, '', mand, '', receipts].join('\n');

// --- Checks, run on the body that is sent ---
const bodyLines = body.split('\n');
for (const tag of ['identity', 'mandatory_load', 'receipts']) {
  const o = bodyLines.filter((l) => l === `<${tag}>`).length, c = bodyLines.filter((l) => l === `</${tag}>`).length;
  if (o !== 1 || c !== 1) throw new Error(`check: ${tag} open ${o} close ${c}`);
}
for (const tag of ['task', 'questions_first', 'output_format', 'isolation', 'output']) {
  if (bodyLines.some((l) => l === `<${tag}>` || l === `</${tag}>`)) throw new Error(`check: trip-2 block <${tag}> present`);
}
const leftBrackets = body.match(/\[(?:DC\/QC\/OC|DC \| QC|explicit file list|your Startup|_evryn-meta\/\.claude\/agents\/dc\.md \|)[^\]]*\]/g) || [];
if (leftBrackets.length) throw new Error('check: unfilled bracket(s): ' + leftBrackets.join(' ; '));
// Each verbatim block must still equal the protocol's, apart from the filled brackets.
const unfill = (s, pairs) => pairs.reduce((a, [f, t]) => a.replace(t, f), s);
const sentIdentity = block(bodyLines, 'identity');
if (sentIdentity !== identity) throw new Error('check: identity changed after fill');
if (block(bodyLines, 'receipts') !== block(core, 'receipts')) throw new Error('check: receipts differ from protocol');
// Task words: hits inside a listed PATH are unavoidable file names; anything else is printed for a human look.
const taskWords = /\b(fix|fixes|fixed|F[1-7]|bypass|QC-F|DC-F2|refusal|refuse|placeholder|mutation|NO-GO|blocker|piece|say why|review|Slack|address|alert)\b/gi;
const hits = [];
bodyLines.forEach((l, i) => { for (const m of l.matchAll(taskWords)) hits.push({ i: i + 1, w: m[0], inPath: l.split('`').some((seg, k) => k % 2 === 1 && seg.toLowerCase().includes(m[0].toLowerCase())), ctx: l.slice(Math.max(0, m.index - 40), m.index + 40) }); });
console.log('check: tags once (identity, mandatory_load, receipts); no trip-2 block; no unfilled bracket; identity and receipts verbatim — OK');
console.log('check: task-word hits in the sent body:', hits.length);
for (const h of hits) console.log(`  line ${h.i} [${h.w}]${h.inPath ? ' (inside a path)' : ''}: …${h.ctx}…`);

const preamble = `## QC-F2: load trip (trip 1 of 2)

🔒 **HELD-SESSION-DOC** — the derived file list and sizing for the T-105 piece-1 fix-round review, an input to its three-trip redesign (Adm Soren 12.10-3, lane Log 19:23) · **RETIRE UPON:** the next lane B Captain commits the fixes QC's three-trip load, built from this list or ruling it unneeded · **OWNER:** AC-CF (lane B AC lineage) · **HELD SINCE:** 2026-12-10

> ⛔ **DO NOT SEND THIS TRIP.** Its \`#cascade-override\` is barred for a change to \`evryn-backend/src/\` (\`_evryn-meta/docs/protocols/ac-orchestration-protocol.md\` 710–712; Adm Soren 12.10-3's ruling, lane Log 19:23). It was sent once, as QC-F2's load trip, at 19:21 on 2026-12-10, and AC-CF7 stopped her at ~19:23 with the load unused. **What survives is the list and the sizing, as inputs.**

> **Truncation check:** the last line of this file should read \`FULL FILE LOADED\`.
>
> **What this is:** the load trip AC-CF7 will send QC-F2, **only on its Captain's message, after the Captain checks this list.** Built by script (\`docs/sessions/crew/2026.12.10-build-qcf2-load-trip.mjs\`, row ${ROW}, mode ${MODE}${MODE === 'S' ? ': ARCHITECTURE and technical-vision sliced, AC-CF7\'s recommendation' : ': every file whole'}) from the verbatim \`<identity>\` (DC/QC/OC), \`<mandatory_load>\` and \`<receipts>\` blocks in \`_evryn-meta/docs/protocols/ac-orchestration-protocol.md\`, each sliced by its exact tag line and asserted to occur once; only the brackets are filled, plus the \`#cascade-override\` line, whose reason is AC-CF7's **proposal** for the Captain to sign or rewrite. **Only the fenced body below is sent, verbatim.** **Agent type \`qc\`, model Opus pinned, background, named QC-F2.** **NOT YET SENT.**

`;
const out = [preamble, '```', body, '```', '', 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED', ''].join('\n');
const dest = path.join(OUTDIR, '2026.12.10-qcf2-load-trip.md');
fs.writeFileSync(dest, out);
console.log('wrote', dest, out.length, 'chars; listed', listed.length, 'files;', noC.length, 'without canary:', noC.map(([p]) => p.split('/').pop()).join(', '));
