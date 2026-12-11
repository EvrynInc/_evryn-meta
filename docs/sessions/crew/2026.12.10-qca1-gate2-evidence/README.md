# Gate 2 evidence: QCA1's review of the Sync Watcher build

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** the raw outputs QCA1's Gate 2 report (`docs/sessions/crew/2026.12.10-qca1-gate2-report.md`) cites. Every `.txt` file was written by the run itself (stdout and stderr redirected). This README and the probe scripts in `probes/` are the only hand-written files. Runs: Thu 2026-12-10, ~16:19–16:55 PT, git 2.52.0.windows.1, Node v25.3.0, on branch `accs1/sync-review` at `14358d24`. Each run used a fresh folder under the scratch root `C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/qca1-scratch/`, which is inside no repo. **Nothing in the worktree was mutated.** Every mutation ran on a copy in scratch.
>
> ⚠️ **This worktree is checked out with `core.autocrlf=true`, so every script under `scripts/sync/` is CRLF in the working tree** (`git ls-files --eol`: `i/lf w/crlf`). The builder's worktree is LF. That difference matters in two places: (1) the builder's mutation runner could not apply 2 of its 25 mutations here (`builder-mutate.out.txt`); (2) the fixture copies hook scripts byte for byte, so both of my `hooks.test.mjs` runs exercised CRLF scripts.

## Re-runs of the builder's own suites and tools

| File | What it shows |
|---|---|
| `00-environment.txt` | date, versions, branch/commit, `core.autocrlf`, no global `core.hooksPath`, and each suite's exit and summary |
| `suite-ledger.out.txt`, `suite-driver.out.txt`, `suite-setup.out.txt`, `suite-hooks.out.txt`, `suite-hooks-failsafe.out.txt`, `suite-watch.out.txt`, `suite-t7-control.out.txt` | the seven suites: 22 + 20 + 15 + 121 + 11 + 48 + 6 = **243 passed, 0 failed**, the same as the conductor's count |
| `suite-hooks-crlf.out.txt` | `hooks.test.mjs --crlf`: 121 passed |
| `builder-mutate.out.txt` | the builder's `mutate.mjs`, run here: **every baseline green; 23 caught, 2 NOT APPLIED** (`watch-no-ledger-locks`, `watch-dryrun-merges`: their multi-line `find` strings are LF and this checkout is CRLF). The runner said so loudly, and that is correct behaviour. |
| `qca1-mutate.out.txt` | my runner (`probes/qca1-mutate.mjs`), which normalises line endings: 15 mutations, every baseline green. 14 behaved as predicted; the 15th (`merge-taken-whole-gone`) turned M1 red and then crashed the suite. Report §5. |
| `qca1-mutate-builder-crlf-pair.out.txt` | the same runner applying the builder's two CRLF-blocked mutations: both caught (6 and 2 checks red), baseline 48/0 |
| `builder-probe-git-internals.out.txt` | `probe-git-internals.mjs` re-run: the same index names and hook arguments the builder recorded |
| `builder-attributes-check.out.txt` | the drafted ledger list against the real `evryn-team-workspace` (read-only, HEAD `be2fefce`, 2,429 tracked files): 1 + 11 + 5 + 11 = 28, none outside the list, none matched twice |

## QCA1's probes (scripts in `probes/`, outputs beside them)

| Output | Probe | What it shows |
|---|---|---|
| `p1-sibling-commit-apis.out.txt` | `p1-sibling-commit-apis.mjs` | `--only`, `--include`, `--fixup`, `--squash`, `-C`/`-c`, `-C @`, `--allow-empty`, `-F -` (the writing protocol's heredoc form), aliases, `merge --squash`, `cherry-pick -n`, `revert -n` and `git am` against the drafted hooks |
| `p2-watcher-staged-index.out.txt` | `p2-watcher-staged-index.mjs` | **with an unrelated file STAGED, the watcher never merges and never escalates** (8 cycles); controls for unstaged changes and for a fast-forward |
| `p3-dryrun-bytes-and-locks.out.txt` | `p3-dryrun-bytes-and-locks.mjs` | a dry-run cycle hashed byte for byte, `.git` included: it rewrites `.git/index` and writes a loose object; seats collide with the watcher's index lock (3 of 247 seat operations in a 25 s race at ~1.7 watcher cycles a second) |
| `p3-dryrun-bytes-and-locks.run1-invalid-starved-loop.out.txt` | (first run) | **INVALID, kept as a record:** my probe's in-process watcher loop was starved by a synchronous seat loop (1 watcher cycle in 25 s). Fixed by running the loop in its own shell. |
| `p4-ledger-rule-shapes.out.txt` | `p4-ledger-rule-shapes.mjs` | F2's honest case refused past ~2,000 lines, **and already in one real ledger**; a dropped final newline refused; **the refusal message's own trailer line launders an accidental rewrite**; `standup-protocol` sanctions wiping a check-in log; an uncommitted `.gitattributes` edit turns the check off; a nested `merge=union` silently un-ledgers a file |
| `p5-rebase-paths-crlf.out.txt` | `p5-rebase-paths-crlf.mjs` | `pre-rebase` forms (no-argument rebase, `pull --rebase` on a lane, `--root`, `--onto`, an explicit `main` argument); ledger paths with a space and "é"; renames, including out of the patterns; a CRLF-stored ledger |
| `p5-rebase-paths-crlf.run1-wrong-expectation.out.txt`, `…run2-probe-setup-error.out.txt` | (earlier runs) | run 1 asserted the wrong refusal message for `--root` (the refusal came through the INTERNAL ERROR path, and that became the finding); run 2 placed a test repo outside the scratch `Code/` and met the drafted pre-commit's loud "CANNOT FIND THE CONTROL-CHARACTER SCANNER", which is the designed behaviour |
| `p6-watcher-shapes.out.txt` | `p6-watcher-shapes.mjs` | two simultaneous watchers converge; **a stale Edit-tool-style write that drops the other machine's entry is COMMITTED by the hook as "in-place corrections"** whenever the lost lines are ≤3 and the writer's own lines fill their place; the watcher with a non-ASCII ledger path; the attribute without the driver falls back to git's text merge |
| `p6-watcher-shapes.run1-wrong-expectation.out.txt` | (first run) | run 1 asserted that the hook would REFUSE the stale write (Phase 2 §7 F3's "detection"). It did not, which is the finding. |
| `p7-failsafe.out.txt` | `p7-failsafe.mjs` | with `refuse-amend.sh` missing, `--no-verify` cannot help, and merges, cherry-picks and rebase steps are refused too; **a rebase is left IN PROGRESS**; an unrecognised index name is refused; the inlined alternative works |
| `p8-retry-bounds-and-fixes.out.txt` | `p8-retry-bounds-and-fixes.mjs` | **a stale ledger lock makes the watcher wait forever without escalating**; the `--cached` fix for P4.7, tried on a scratch copy, refuses the wipe and still passes appends; an aborted, hook-refused merge leaves a seat's unrelated edit intact |
| `vscode-commit-args.out.txt` | (shell) | VS Code 1.150's git extension builds `git commit --quiet --allow-empty-message --file -` (plus `--all` / `--amend`) with **no pathspec**, so its Commit button is a bare commit |

## How to re-run

From the worktree root: `SYNC_SCRATCH=<a fresh folder outside every repo> node <script>`. Every probe imports the builder's `helpers.mjs` and `fixture-code.mjs`, builds its own scratch repos, and refuses to run without `SYNC_SCRATCH` or inside a git repo.

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
