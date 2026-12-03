### BASELINE (start) — unmutated tree
- suites (filter "footer"): runner exit 0; assertions     82 (82 passed, 0 failed) | === ALL GREEN ===
    PASS           test-ai-footer.ts                            0.3s  44 assertion(s)
    PASS           test-footer-structural.ts                    2.5s  19 assertion(s)
    PASS           test-footer-send.ts                          2.6s  19 assertion(s)
- npm run typecheck: exit 0
BASELINE GREEN (toolchain good)

### Q2 — bypass: a Gmail drafts.send wire-send added in client.ts (no footer)
- applied + verified on disk: src/email/client.ts (git diff --stat:  1 file changed, 5 insertions(+))
- suites (filter "footer"): runner exit 0 -> green; assertions     82 (82 passed, 0 failed) | === ALL GREEN ===
- npm run typecheck: exit 0 -> green
VERDICT: suites GREEN / typecheck GREEN -> NOT CAUGHT (behavior removed, everything green)
restored: git status --porcelain -- src tests is empty

### Q3 — bypass: an aliased sendEmail sends an EXTERNAL mail on the no-footer provenance
- applied + verified on disk: src/email/poll.ts (git diff --stat:  1 file changed, 5 insertions(+))
- suites (filter "footer"): runner exit 0 -> green; assertions     82 (82 passed, 0 failed) | === ALL GREEN ===
- npm run typecheck: exit 0 -> green
VERDICT: suites GREEN / typecheck GREEN -> NOT CAUGHT (behavior removed, everything green)
restored: git status --porcelain -- src tests is empty

### Q4 — legal-block font constant set absurdly large (40px) — is the VALUE pinned?
- applied + verified on disk: src/email/footer.ts (git diff --stat:  1 file changed, 1 insertion(+), 1 deletion(-))
- suites (filter "footer"): runner exit 0 -> green; assertions     82 (82 passed, 0 failed) | === ALL GREEN ===
- npm run typecheck: exit 0 -> green
VERDICT: suites GREEN / typecheck GREEN -> NOT CAUGHT (behavior removed, everything green)
restored: git status --porcelain -- src tests is empty

### Q5 — verbatim chain: footer.ts AND the fixture changed identically (manifest unchanged)
- applied + verified on disk: src/email/footer.ts, tests/fixtures/manifest-5c-ai-footer.txt (git diff --stat:  2 files changed, 2 insertions(+), 2 deletions(-))
- suites (filter "footer"): runner exit 1 -> RED; assertions     82 (81 passed, 1 failed) | === 1 SUITE(S) NOT GREEN ===
    FAIL           test-ai-footer.ts                            0.4s  1 assertion(s) failed
      FAIL  fixture still equals manifest §5 (c) on disk (re-copy the fixture if Mira's text changed)
- npm run typecheck: exit 0 -> green
VERDICT: suites RED / typecheck GREEN -> CAUGHT
restored: git status --porcelain -- src tests is empty

### Q6 — HTML part rendered WITHOUT the footer (sibling of M12)
- applied + verified on disk: src/email/client.ts (git diff --stat:  1 file changed, 1 insertion(+), 1 deletion(-))
- suites (filter "footer"): runner exit 1 -> RED; assertions     82 (77 passed, 5 failed) | === 2 SUITE(S) NOT GREEN ===
    FAIL           test-footer-structural.ts                    2.3s  1 assertion(s) failed
    FAIL           test-footer-send.ts                          2.3s  4 assertion(s) failed
      FAIL  approved_outbound: text/html carries the footer block exactly once
      FAIL  approved_outbound: text/html carries buildAiFooter().html verbatim, last before </body>
      FAIL  empty_body_bounce: text/html carries the footer block exactly once
      FAIL  empty_body_bounce: text/html carries buildAiFooter().html verbatim, last before </body>
      FAIL  the text/html part is rendered with the footer HTML (outbound.footerHtml)
- npm run typecheck: exit 0 -> green
VERDICT: suites RED / typecheck GREEN -> CAUGHT
restored: git status --porcelain -- src tests is empty

### Q7 — renderMarkdownToHtml silently drops the footer it is handed
- applied + verified on disk: src/email/client.ts (git diff --stat:  1 file changed, 1 insertion(+), 1 deletion(-))
- suites (filter "footer"): runner exit 1 -> RED; assertions     82 (78 passed, 4 failed) | === 1 SUITE(S) NOT GREEN ===
    FAIL           test-footer-send.ts                          2.4s  4 assertion(s) failed
      FAIL  approved_outbound: text/html carries the footer block exactly once
      FAIL  approved_outbound: text/html carries buildAiFooter().html verbatim, last before </body>
      FAIL  empty_body_bounce: text/html carries the footer block exactly once
      FAIL  empty_body_bounce: text/html carries buildAiFooter().html verbatim, last before </body>
- npm run typecheck: exit 0 -> green
VERDICT: suites RED / typecheck GREEN -> CAUGHT
restored: git status --porcelain -- src tests is empty

### BASELINE (end) — unmutated tree
- suites (filter "footer"): runner exit 0; assertions     82 (82 passed, 0 failed) | === ALL GREEN ===
    PASS           test-ai-footer.ts                            0.5s  44 assertion(s)
    PASS           test-footer-structural.ts                    2.8s  19 assertion(s)
    PASS           test-footer-send.ts                          3.1s  19 assertion(s)
- npm run typecheck: exit 0
BASELINE GREEN (toolchain good)

