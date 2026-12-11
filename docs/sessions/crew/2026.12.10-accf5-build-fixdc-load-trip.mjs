// Builds the piece-1 fix DC's load trip (trip 1 of 2) from the orchestration protocol's verbatim blocks,
// sized at bytes / 2.47 + 60K + 40K (AC-CF3's trap 2). Only the brackets are filled.
// Written 2026-12-10 by AC-CF5, from AC-CF4's 2026.12.10-accf4-build-fixdc-load-trip.mjs (which stays as the
// record of the pre-ruling list, 560ba5c). Changes from it: Adm Soren 12.10-1's 15:56 ruling (lane brief Log,
// e69399f3) drops src/triage/classify.ts and src/notify/slack.ts and adds src/config.ts plus the three
// send-path tests; AC-CF5 adds five files the work will read or decide on (row 2, below), for the Captain to check.
// Run from anywhere: node <this file> [1|2]   (default 2 = the ruled list plus AC-CF5's additions; 1 = ruled list only)
// Prints the size table and the checks; writes the trip to docs/sessions/crew/2026.12.10-accf5-fixdc-load-trip.md.
// Line counts are refreshed from disk on every run.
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
identity = fill(identity, 'You are a [DC/QC/OC] spun', 'You are a DC spun');
identity = fill(identity, '[_evryn-meta/.claude/agents/dc.md | _evryn-meta/.claude/agents/qc.md | _evryn-meta/.claude/agents/oc.md]', '_evryn-meta/.claude/agents/dc.md');
mand = fill(mand, 'Load [your Startup Context Cascade — the section by exactly that name in your operating manual (the file named in <identity>, above) | your Light Startup Context Cascade — the section by exactly that name in your operating manual | your Full Startup Context Cascade — the section by exactly that name in your operating manual | the files listed below, which together make up your startup context]', 'Load your Startup Context Cascade — the section by exactly that name in your operating manual (the file named in <identity>, above)');
mand = fill(mand, 'is not [DC | QC | OC | AC | Soren | Mira | …]', 'is not DC');

const BE = 'evryn-backend-crisisfooter';
const MIRA = 'evryn-team-workspace/shared/projects/product/2026/2026.11.17-evryn-first-conversation-readiness';
const ID = 'Evryn\'s identity file (runtime: it programs her behavior)';
// [path, what it IS (never what it is for), row]
//   row 1 = the ruled list (AC-CF4's row 1, as ruled by Adm Soren 12.10-1 at 15:56)
//   row 2 = AC-CF5's additions: files the work will read or decide on, for the Captain to check
const full = [
  ['_evryn-meta/.claude/agents/dc.md', 'your operating manual', 1],
  ['_evryn-meta/docs/hub/roadmap.md', 'the Hub', 1],
  [`${BE}/docs/ARCHITECTURE.md`, 'the product architecture of record', 1],
  [`${BE}/docs/BUILD-EVRYN-MVP.md`, 'the active BUILD doc', 1],
  ['_evryn-meta/docs/protocols/ac-writing-protocol.md', 'the writing protocol', 1],
  [`${MIRA}/2026.11.20-combined-change-manifest.md`, 'Mira\'s combined-change manifest for Evryn\'s identity files', 1],
  [`${MIRA}/2026.12.02-combined-change-v5/2026.12.02-v5-delta.md`, 'Mira\'s version-5 change note', 1],
  ...[
    'identity/core.md', 'identity/activities/gatekeeper-onboarding.md', 'identity/activities/onboarding.md',
    'identity/activities/reflection.md', 'identity/activities/triage.md', 'identity/internal-reference/declining.md',
    'identity/internal-reference/feedback-guidance.md', 'identity/internal-reference/trust-arc-scripts.md',
    'identity/public-knowledge/company-context.md', 'identity/situations/gatekeeper.md', 'identity/situations/operator.md',
  ].map((p) => [`${BE}/${p}`, ID, 1]),
  [`${BE}/src/email/client.ts`, 'runtime source', 1],
  [`${BE}/src/email/footer.ts`, 'runtime source', 1],
  [`${BE}/src/approval/flow.ts`, 'runtime source', 1],
  [`${BE}/src/email/poll.ts`, 'runtime source', 1],
  [`${BE}/src/email/detect.ts`, 'runtime source', 1],
  [`${BE}/src/email/process.ts`, 'runtime source', 1],
  [`${BE}/src/config.ts`, 'runtime source', 1], // Captain 12.10-2's condition (15:55) and Adm Soren 12.10-1's ruling (15:56)
  [`${BE}/docs/atlas/02-email-ingest.md`, 'Code Atlas section 02', 1],
  [`${BE}/docs/atlas/05-approval-and-notify.md`, 'Code Atlas section 05', 1],
  [`${BE}/docs/dependency-map.md`, 'the machine-generated dependency map', 1],
  [`${BE}/tests/test-ai-footer.ts`, 'an existing test suite', 1],
  [`${BE}/tests/test-footer-send.ts`, 'an existing test suite', 1],
  [`${BE}/tests/test-footer-structural.ts`, 'an existing test suite', 1],
  [`${BE}/tests/fixtures/manifest-5c-ai-footer.txt`, 'a test fixture', 1],
  [`${BE}/tests/test-sendemail-provenance.ts`, 'an existing test suite', 1], // the 15:56 ruling
  [`${BE}/tests/test-send-allowlist.ts`, 'an existing test suite', 1], // the 15:56 ruling
  [`${BE}/tests/test-review-send-format.ts`, 'an existing test suite', 1], // the 15:56 ruling
  // AC-CF5's additions (row 2): read-or-decide files, see the 2026-12-10 AC-CF5 Log entry for the reason on each
  [`${BE}/scripts/run-tests.ts`, 'the test runner', 2],
  [`${BE}/package.json`, 'the package manifest', 2],
  [`${BE}/tests/env-bootstrap.ts`, 'a shared test helper that sets the test environment', 2],
  [`${BE}/tests/env-seed.ts`, 'a shared test helper that seeds the test environment', 2],
  [`${BE}/src/db/env-guard.ts`, 'runtime source', 2],
];
const sprint = `${BE}/docs/SPRINT-V0.2-HARDENING.md`;
const spans = [[115, 174], [181, 197], [203, 233], [350, 364], [396, 402]];
// Trip-2 reading (task-revealing, per the protocol's "lane brief is trip-2 reading", Ballot 1 (a)); sized, never on trip 1.
const trip2 = [
  '_evryn-meta-crisisfooter/docs/sessions/crew/2026.12.03-qcf-piece1-review.md',
  '_evryn-meta-crisisfooter/docs/sessions/crew/2026.12.03-qcf-evidence/qc-mutations.mjs',
];

for (const p of [...full.map((f) => f[0]), sprint, ...trip2]) if (!fs.existsSync(path.join(CODE, p))) throw new Error('missing ' + p);
// The SPRINT slices must still land on what the list says they are.
const sp = lines(sprint);
const expectAt = [[115, /^## 🚦 GATES/], [181, /^### 🔴 Gate-BURN/], [203, /^118\. /], [350, /^105\. /], [396, /^122\. /]];
for (const [n, re] of expectAt) if (!re.test(sp[n - 1])) throw new Error(`SPRINT slice start ${n} does not match ${re}: ${sp[n - 1].slice(0, 60)}`);

const bytes = (p) => Buffer.byteLength(raw(p), 'utf8');
const sliceBytes = spans.reduce((a, [s, e]) => a + Buffer.byteLength(sp.slice(s - 1, e).join('\n') + '\n', 'utf8'), 0);
const row = (r) => full.filter((f) => f[2] <= r).reduce((a, [p]) => a + bytes(p), 0) + sliceBytes;
const t2 = trip2.reduce((a, p) => a + bytes(p), 0);
const est = (b) => Math.round(b / 2.47 / 1000 + 60 + 40);
const fmt = (b) => b.toLocaleString('en-US');
console.log('row1 (ruled) files', full.filter((f) => f[2] === 1).length, 'bytes', fmt(row(1)), '-> trip1', est(row(1)) + 'K, +trip2 reads', est(row(1) + t2) + 'K');
console.log('row1+row2 (+AC-CF5 adds) files', full.length, 'bytes', fmt(row(2)), '-> trip1', est(row(2)) + 'K, +trip2 reads', est(row(2) + t2) + 'K');
console.log('trip2 bytes', fmt(t2), '| sprint slices bytes', fmt(sliceBytes));

const ROW = process.argv[2] === '1' ? 1 : 2;
const listed = full.filter((f) => f[2] <= ROW);
const withC = listed.filter(([p]) => hasCanary(p));
const noC = listed.filter(([p]) => !hasCanary(p));
const fmtItem = ([p, what]) => hasCanary(p)
  ? `- \`${p}\` (full — ${nLines(p)} lines; read to the bottom canary) — ${what}`
  : `- \`${p}\` (full — ${nLines(p)} lines) — ${what}`;
const items = [];
for (const f of withC.slice(0, 4)) items.push(fmtItem(f));
items.push(`- \`${sprint}\` lines ${spans.map(([s, e]) => `${s}–${e}`).join(', ').replace(/, ([^,]*)$/, ' and $1')} only — the active SPRINT doc: its GATES section, Gate-BURN, and Steps 118, 105 and 122`);
for (const f of withC.slice(4)) items.push(fmtItem(f));
if (noC.length) {
  items.push(`- The ${noC.length} code files below carry no canary by design; for those, 'full' means line 1 through the true final line, verified against the stated count.`);
  for (const f of noC) items.push(fmtItem(f));
}
const listText = items.join('\n') + '\n\nPaths are rooted at the shared parent folder that holds every Evryn repo as a sibling. Line counts were taken with `node` (lines in the file, a trailing newline not counted); they are a hypothesis — trust your own read to the canary and flag any difference.';
mand = fill(mand, '- [explicit file list — EVERY file, EACH with its line span (`(full — N lines)` for a whole file, or the exact lines for a slice); include the agent\'s own operating manual (list it here too, even though <identity> already told them to read it, so the list is complete and unambiguous), the full cascade, and any task-specific files]', listText);

// What is sent to the DC is exactly the fenced body below, and nothing outside it.
const body = [identity, '', mand, '', receipts].join('\n');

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
// Task words: any hit is printed with context; hits inside a listed file PATH are the unavoidable file names.
const taskWords = /\b(fix|fixes|F[1-7]|bypass|QC-F|refusal|refuse|placeholder|mutation|NO-GO|blocker|piece|say why|structural test|review)\b/gi;
const hits = [];
bodyLines.forEach((l, i) => { for (const m of l.matchAll(taskWords)) hits.push({ i: i + 1, w: m[0], inPath: /`[^`]*`/.test(l) && l.split('`').some((seg, k) => k % 2 === 1 && seg.toLowerCase().includes(m[0].toLowerCase())), ctx: l.slice(Math.max(0, m.index - 40), m.index + 40) }); });
console.log('check: tags once (identity, mandatory_load, receipts); no trip-2 block; no unfilled bracket — OK');
console.log('check: task-word hits in the sent body:', hits.length, hits.length ? '' : '(none)');
for (const h of hits) console.log(`  line ${h.i} [${h.w}]${h.inPath ? ' (inside a path)' : ''}: …${h.ctx}…`);

const preamble = `## AC-CF5's fix DC: load trip (trip 1 of 2)

🔒 **HELD-SESSION-DOC** — the fix DC's load list, rebuilt on Adm Soren 12.10-1's 15:56 ruling · **RETIRE UPON:** the fix DC's load is verified and its work trip sent · **OWNER:** AC-CF (lane B AC lineage) · **HELD SINCE:** 2026-12-10

> **Truncation check:** the last line of this file should read \`FULL FILE LOADED\`.
>
> **What this is:** the load trip AC-CF5 will send the fix DC, **once the Captain verifies this list and the Admiral checks that PASS**. Built by script (\`docs/sessions/crew/2026.12.10-accf5-build-fixdc-load-trip.mjs\`, row ${ROW}: ${ROW === 2 ? 'the ruled list plus AC-CF5\'s five additions' : 'the ruled list only'}) from the verbatim \`<identity>\` (DC/QC/OC), \`<mandatory_load>\` and \`<receipts>\` blocks in \`_evryn-meta/docs/protocols/ac-orchestration-protocol.md\`, each sliced by its exact tag line and asserted to occur once; only the brackets are filled. **Only the fenced body below is sent, verbatim.** **Model: Opus, pinned. Background.** **NOT YET SENT.** It supersedes AC-CF4's pre-ruling \`2026.12.10-accf4-fixdc-load-trip.md\` (\`560ba5c\`), which must not be sent.

`;
const out = [preamble, '```', body, '```', '', 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED', ''].join('\n');
const dest = path.join(OUTDIR, '2026.12.10-accf5-fixdc-load-trip.md');
fs.writeFileSync(dest, out);
console.log('wrote', dest, out.length, 'chars; listed', listed.length, 'files + sprint slices;', noC.length, 'without canary:', noC.map(([p]) => p.split('/').pop()).join(', '));
