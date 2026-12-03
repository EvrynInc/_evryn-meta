// QC-F mutation controls for T-105 piece 1. Runs ONLY in the sandbox worktree
// evryn-backend-cf-qcsandbox (detached at 280c979). Never the tree under review.
//
// Per run: BASELINE first (unmutated suites + typecheck, same invocation), then each
// mutation: exact-string edits (each must match exactly once), proof the edit is on
// disk (re-read + git diff --stat), the suites via the repo's own sanitised runner
// (scripts/run-tests.ts --filter), `npm run typecheck` as a SEPARATE verdict column,
// restore with git checkout, prove src/ + tests/ clean. BASELINE again at the end.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";

const ROOT = process.cwd();
if (!ROOT.replace(/\\/g, "/").endsWith("evryn-backend-cf-qcsandbox")) {
  throw new Error(`refusing to run outside the QC sandbox: ${ROOT}`);
}
if (process.env.RUN_LIVE_DB_TESTS) throw new Error("RUN_LIVE_DB_TESTS is set; refusing");
const TSX = "node_modules/tsx/dist/cli.mjs";
const OUT = "_qc-out";

const CANARY = "// Truncation canary — DO NOT REMOVE: FULL FILE LOADED";

const M = [
  // ---- DC-F's thirteen, edits copied verbatim from its script ----
  { id: "M1", behavior: "footer removed at the chokepoint",
    edits: [["src/email/client.ts", "const outbound = composeOutboundBody(options.body, options.provenance);", "const outbound = { plain: options.body, footerHtml: null as string | null };"]], filter: "footer" },
  { id: "M2", behavior: "footer doubled",
    edits: [["src/email/footer.ts", "return { plain: `${body}\\n\\n${footer.plain}`, footerHtml: footer.html };", "return { plain: `${body}\\n\\n${footer.plain}\\n\\n${footer.plain}`, footerHtml: footer.html + footer.html };"]], filter: "footer" },
  { id: "M3", behavior: "approved_outbound -> no_footer",
    edits: [["src/email/footer.ts", "approved_outbound: \"footer\",", "approved_outbound: \"no_footer\","]], filter: "footer" },
  { id: "M4", behavior: "empty_body_bounce -> no_footer",
    edits: [["src/email/footer.ts", "empty_body_bounce: \"footer\",", "empty_body_bounce: \"no_footer\","]], filter: "footer" },
  { id: "M5", behavior: "operator_review -> footer (double-footered review)",
    edits: [["src/email/footer.ts", "operator_review: \"no_footer\",", "operator_review: \"footer\","]], filter: "footer" },
  { id: "M6", behavior: "preview removed from formatReviewEmail",
    edits: [["src/approval/flow.ts", "const approvedSendFooter = footerForProvenance(\"approved_outbound\");", "const approvedSendFooter = null as ReturnType<typeof footerForProvenance>;"]], filter: "footer" },
  { id: "M7", behavior: "one comma removed from the verbatim text",
    edits: [["src/email/footer.ts", "\"In crisis? Call or text 988, any hour.\",", "\"In crisis? Call or text 988 any hour.\","]], filter: "footer" },
  { id: "M8", behavior: "placeholder registry token broken",
    edits: [["src/email/footer.ts", "token: \"[say why]\",", "token: \"[say-why]\","]], filter: "footer" },
  { id: "M9", behavior: "a Gmail messages.send added in poll.ts",
    edits: [["src/email/poll.ts", CANARY, "export async function sneakySend(gmail: any) { await gmail.users.messages.send({ userId: \"me\", requestBody: { raw: \"\" } }); }\n" + CANARY]], filter: "footer" },
  { id: "M10", behavior: "new provenance with no footer decision",
    edits: [
      ["src/email/client.ts", "  | \"empty_body_bounce\";", "  | \"empty_body_bounce\"\n  | \"after_hours_reply\";"],
      ["src/email/client.ts", "  \"empty_body_bounce\",\n]);", "  \"empty_body_bounce\",\n  \"after_hours_reply\",\n]);"],
    ], filter: "footer" },
  { id: "M11", behavior: "small-font/italic style removed",
    edits: [["src/email/footer.ts", "font-size: ${AI_FOOTER_LEGAL_BLOCK_FONT_SIZE}; font-style: italic;", ""]], filter: "footer" },
  { id: "M12", behavior: "plain part built from the un-footered body",
    edits: [["src/email/client.ts", "Buffer.from(outbound.plain, \"utf8\")", "Buffer.from(options.body, \"utf8\")"]], filter: "footer" },
  { id: "M13", behavior: "external send switched to a no-footer provenance",
    edits: [["src/email/poll.ts", "provenance: \"empty_body_bounce\",", "provenance: \"operator_review\","]], filter: "footer" },

  // ---- QC-F's own controls (absence probes + siblings) ----
  { id: "Q1", behavior: "bypass: a new client.ts function calls defaultSendTransport directly (no footer)",
    edits: [["src/email/client.ts", "// Truncation canary — DO NOT REMOVE: FULL FILE LOADED", "export async function sendRawBypass(raw: string): Promise<void> {\n  await defaultSendTransport(raw);\n}\n\n// Truncation canary — DO NOT REMOVE: FULL FILE LOADED"]], filter: null },
  { id: "Q2", behavior: "bypass: a Gmail drafts.send wire-send added in client.ts (no footer)",
    edits: [["src/email/client.ts", "// Truncation canary — DO NOT REMOVE: FULL FILE LOADED", "export async function draftSendBypass(id: string): Promise<void> {\n  const gmail = getGmail();\n  await gmail.users.drafts.send({ userId: \"me\", requestBody: { id } });\n}\n\n// Truncation canary — DO NOT REMOVE: FULL FILE LOADED"]], filter: null },
  { id: "Q3", behavior: "bypass: an aliased sendEmail sends an EXTERNAL mail on the no-footer provenance",
    edits: [["src/email/poll.ts", CANARY, "export async function aliasedBounce(to: string): Promise<void> {\n  const send = sendEmail;\n  await send({ to, subject: \"x\", body: \"y\", provenance: \"operator_review\" });\n}\n\n" + CANARY]], filter: null },
  { id: "Q4", behavior: "legal-block font constant set absurdly large (40px) — is the VALUE pinned?",
    edits: [["src/email/footer.ts", "export const AI_FOOTER_LEGAL_BLOCK_FONT_SIZE = \"11px\";", "export const AI_FOOTER_LEGAL_BLOCK_FONT_SIZE = \"40px\";"]], filter: null },
  { id: "Q5", behavior: "verbatim chain: footer.ts AND the fixture changed identically (manifest unchanged)",
    edits: [
      ["src/email/footer.ts", "\"In crisis? Call or text 988, any hour.\",", "\"In crisis? Call or text 988 any hour.\","],
      ["tests/fixtures/manifest-5c-ai-footer.txt", "> In crisis? Call or text 988, any hour.", "> In crisis? Call or text 988 any hour."],
    ], filter: "footer" },
  { id: "Q6", behavior: "HTML part rendered WITHOUT the footer (sibling of M12)",
    edits: [["src/email/client.ts", "const htmlBody = await renderMarkdownToHtml(options.body, outbound.footerHtml);", "const htmlBody = await renderMarkdownToHtml(options.body, null);"]], filter: "footer" },
  { id: "Q7", behavior: "renderMarkdownToHtml silently drops the footer it is handed",
    edits: [["src/email/client.ts", "    (footerHtml ?? \"\") +", "    \"\" +"]], filter: "footer" },
];

const count = (h, n) => h.split(n).length - 1;
const lines = [];
const log = (s) => { lines.push(s); console.log(s); };

function runSuites(filter, tag) {
  const args = [TSX, "scripts/run-tests.ts"];
  if (filter) args.push("--filter", filter);
  const r = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const text = (r.stdout ?? "") + (r.stderr ?? "");
  fs.writeFileSync(`${OUT}/run-${tag}.txt`, text);
  const suiteLines = text.split(/\r?\n/).filter((l) => /^\s{2}(PASS|FAIL|BOOT-FAIL|ERROR|TIMEOUT|NO-ASSERTIONS)\s+\S+\.ts\s/.test(l));
  const notGreen = suiteLines.filter((l) => !/^\s{2}(PASS|NO-ASSERTIONS)\s/.test(l));
  const failAsserts = text.split(/\r?\n/).filter((l) => /^\s{2}FAIL\s{2}\S/.test(l));
  const summary = text.split(/\r?\n/).filter((l) => /^\s{2}assertions\s|=== (ALL GREEN|\d+ SUITE)/.test(l)).map((l) => l.trim());
  return { exit: r.status, suiteLines, notGreen, failAsserts, summary };
}

function runTypecheck(tag) {
  const r = spawnSync("npm", ["run", "typecheck"], { encoding: "utf8", shell: true, maxBuffer: 64 * 1024 * 1024 });
  const text = (r.stdout ?? "") + (r.stderr ?? "");
  fs.writeFileSync(`${OUT}/typecheck-${tag}.txt`, text);
  const errs = text.split(/\r?\n/).filter((l) => /error TS\d+/.test(l));
  return { exit: r.status, errs };
}

function baseline(tag) {
  const s = runSuites("footer", `baseline-${tag}`);
  const t = runTypecheck(`baseline-${tag}`);
  log(`### BASELINE (${tag}) — unmutated tree`);
  log(`- suites (filter "footer"): runner exit ${s.exit}; ${s.summary.join(" | ")}`);
  s.suiteLines.forEach((l) => log(`    ${l.trim()}`));
  log(`- npm run typecheck: exit ${t.exit}${t.errs.length ? ` (${t.errs.length} TS errors)` : ""}`);
  const ok = s.exit === 0 && s.notGreen.length === 0 && t.exit === 0;
  log(`BASELINE ${ok ? "GREEN (toolchain good)" : "NOT GREEN — every verdict below is UNTRUSTWORTHY"}\n`);
  if (!ok) throw new Error("baseline not green");
}

const only = process.argv.slice(2);
baseline("start");

for (const m of M) {
  if (only.length && !only.includes(m.id)) continue;
  // Resume run after the memory-pressure kill: lighter filter only (see report).
  if (process.env.QC_LIGHT === "1") m.filter = "footer";
  const touched = new Set();
  for (const [file, find, repl] of m.edits) {
    const raw = fs.readFileSync(file, "utf8");
    const crlf = raw.includes("\r\n");
    const text = raw.replace(/\r\n/g, "\n");
    const n = count(text, find);
    if (n !== 1) throw new Error(`${m.id}: expected exactly 1 match in ${file}, found ${n}: ${find}`);
    const next = text.replace(find, repl);
    if (next === text) throw new Error(`${m.id}: edit did not change ${file}`);
    fs.writeFileSync(file, crlf ? next.replace(/\n/g, "\r\n") : next);
    touched.add(file);
  }
  // Prove on disk.
  for (const [file, find, repl] of m.edits) {
    const t = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const applied = repl.length === 0 ? count(t, find) === 0 : t.includes(repl) && (repl.includes(find) || count(t, find) === 0);
    if (!applied) throw new Error(`${m.id}: break NOT present on disk in ${file}`);
  }
  const stat = execFileSync("git", ["diff", "--stat", "--", ...touched], { encoding: "utf8" }).trim().split(/\r?\n/).pop();
  const s = runSuites(m.filter, m.id);
  const t = runTypecheck(m.id);
  const suitesRed = s.exit !== 0 || s.notGreen.length > 0;
  log(`### ${m.id} — ${m.behavior}`);
  log(`- applied + verified on disk: ${[...touched].join(", ")} (git diff --stat: ${stat})`);
  log(`- suites (${m.filter ? `filter "${m.filter}"` : "FULL npm test run"}): runner exit ${s.exit} -> ${suitesRed ? "RED" : "green"}; ${s.summary.join(" | ")}`);
  s.notGreen.forEach((l) => log(`    ${l.trim()}`));
  s.failAsserts.slice(0, 10).forEach((l) => log(`      ${l.trim()}`));
  log(`- npm run typecheck: exit ${t.exit} -> ${t.exit !== 0 ? "RED" : "green"}${t.errs.length ? `; ${t.errs.slice(0, 2).map((e) => e.trim()).join(" || ")}` : ""}`);
  log(`VERDICT: suites ${suitesRed ? "RED" : "GREEN"} / typecheck ${t.exit !== 0 ? "RED" : "GREEN"} -> ${suitesRed || t.exit !== 0 ? "CAUGHT" : "NOT CAUGHT (behavior removed, everything green)"}`);
  execFileSync("git", ["checkout", "--", ...touched]);
  const status = execFileSync("git", ["status", "--porcelain", "--", "src", "tests"], { encoding: "utf8" }).trim();
  if (status) throw new Error(`${m.id}: tree not clean after restore: ${status}`);
  log(`restored: git status --porcelain -- src tests is empty\n`);
}

baseline("end");
fs.writeFileSync(`${OUT}/qc-mutation-results${only.length ? "-" + only.join("-") : ""}.md`, lines.join("\n") + "\n");
