# Gate 3 evidence: the fix trip

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** the raw outputs DCA1's Gate 3 addendum (`docs/sessions/crew/2026.12.10-dca1-gate3-report.md`) cites. Every `.txt` here was written by its run (stdout and stderr redirected); this README is the only hand-written file. Runs: Thu 2026-12-10 ~17:00–18:30 PT, git 2.52.0.windows.1, from `accs1/sync-build` at `03a0deec` (the code); the hooks suites and the final mutation runs at `dba330ee` (the hooks test's robustness fix and the N6 probe). Scratch root `SYNC_SCRATCH` = `C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/dca1-scratch`.

| File | Script | What it shows |
|---|---|---|
| `00-environment.txt` | (shell) | versions, the commit tested, each suite's exit code |
| `ledger.test.out.txt` | `ledger.test.mjs` | B2's shapes refused (QCA1's own line shape included), T15 green, N2 at 2,100 lines, C5 |
| `driver.test.out.txt` | `driver.test.mjs` | the driver, plus D8 (N7) and the corrected T12 claim (C1) |
| `setup.test.out.txt` | `setup.test.mjs` | unchanged behaviour |
| `hooks.test.out.txt`, `hooks.test.crlf.out.txt` | `hooks.test.mjs` (LF, then CRLF hooks) | in EACH of the five repos: the archive rule's five cases (c1–c5), B3 (i) and (ii), N1, N3, N6, N7, C4, plus every Gate 1 flow |
| `hooks-failsafe.test.out.txt` | `hooks-failsafe.test.mjs` | B4 closed: with all of `scripts/sync/hooks/` gone, a merge, a cherry-pick and a rebase go through, and `--amend` is still refused; C6 |
| `watch.test.out.txt` | `watch.test.mjs` | B1 (P2.1 and P8.1 shapes, held lock, hold limit, one counter, reset, dry-run "WOULD BE REFUSED"), C2, N5, `--switch-on` |
| `t7-control.test.out.txt` | `t7-control.test.mjs` | unchanged |
| `attributes-check.out.txt` | `attributes-check.mjs` | (e): the year-agnostic list against the real `evryn-team-workspace` (read-only): 28 files, none outside the list; synthetic 2027 paths |
| `probe-git-internals.out.txt` | `probe-git-internals.mjs` | the index names and hook arguments the hooks rest on, re-confirmed |
| `probe-partial-commits.out.txt` | `probe-partial-commits.mjs` | N6's basis: a conflicted cherry-pick cannot be concluded by path; a conflicted revert and `revert -n` can |
| `mutate.out.txt` | `mutate.mjs` (at `dba330ee`) | every mutation on LF sandbox copies: break applied, guarding test run from the sandbox, the checks that went red against a green baseline. **35 of 35** |
| `mutate.crlf.out.txt` | `mutate.mjs --crlf` (at `dba330ee`) | the same on CRLF sandbox copies (the line-ending-proof runner). **35 of 35** |
| `mutate.run1-crashing-hooks-test.out.txt`, `mutate.crlf.run1-crashing-hooks-test.out.txt` | `mutate.mjs` (at `03a0deec`) | **NOT a proof, kept as a record:** 26 of 35, because eight hooks mutations crashed the test after their check went red (fixed in `dba330ee`), and one expectation of mine was wrong |

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
