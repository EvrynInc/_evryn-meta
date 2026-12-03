// QC-F independent verbatim check: footer.ts AI_FOOTER_LINES vs manifest §5 (c),
// compared as code points, plus a control-character scan of the change's files.
import fs from "node:fs";
import path from "node:path";
import { AI_FOOTER_LINES, buildAiFooter } from "../src/email/footer.ts";

const manifestPath = path.resolve(
  import.meta.dirname, "..", "..", "evryn-team-workspace", "shared", "projects", "product", "2026",
  "2026.11.17-evryn-first-conversation-readiness", "2026.11.20-combined-change-manifest.md",
);
const m = fs.readFileSync(manifestPath, "utf8").replace(/\r\n/g, "\n").split("\n");
const src = m.slice(136, 142); // lines 137-142 (1-based)
console.log("manifest lines 137-142:");
src.forEach((l, i) => console.log(`  ${137 + i}: ${JSON.stringify(l)}`));
let ok = src.length === AI_FOOTER_LINES.length;
src.forEach((l, i) => {
  const want = l.replace(/^> /, "");
  const got = AI_FOOTER_LINES[i];
  const same = want === got;
  if (!same) ok = false;
  console.log(`  line ${i + 1}: ${same ? "IDENTICAL" : "DIFFERS"}`);
  if (!same) console.log(`    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
});
const cps = (s: string) => [...s].filter((c) => c.codePointAt(0)! > 126 || c.codePointAt(0)! < 32).map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`);
console.log("non-ASCII/control code points in stored footer:", JSON.stringify(AI_FOOTER_LINES.map(cps)));
console.log("non-ASCII/control code points in manifest 137-142:", JSON.stringify(src.map(cps)));
console.log(`VERBATIM ${ok ? "PASS" : "FAIL"}`);

// Rendered forms, for the report.
const f = buildAiFooter();
console.log("--- plain ---\n" + f.plain);
console.log("--- html ---\n" + f.html);

// NUL / control-byte scan of the change's files.
const files = [
  "src/email/footer.ts", "src/email/client.ts", "src/approval/flow.ts",
  "tests/test-ai-footer.ts", "tests/test-footer-send.ts", "tests/test-footer-structural.ts",
  "tests/fixtures/manifest-5c-ai-footer.txt", "docs/atlas/02-email-ingest.md",
  "docs/atlas/05-approval-and-notify.md", "docs/dependency-map.md",
];
for (const rel of files) {
  const buf = fs.readFileSync(path.resolve(import.meta.dirname, "..", rel));
  let bad = 0;
  for (const b of buf) if (b < 32 && b !== 9 && b !== 10 && b !== 13) bad++;
  console.log(`control-bytes ${rel}: ${bad}`);
}
