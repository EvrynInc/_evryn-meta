# Gate 1 evidence: the Sync Watcher's code and tests

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** the raw outputs DCA1's Gate 1 report (`docs/sessions/crew/2026.12.10-dca1-gate1-report.md`) cites. Every `.txt` file here was written by the run itself (stdout and stderr redirected); this README is the only hand-written file. Runs: Thu 2026-12-10 ~15:08–16:15 PT, git 2.52.0.windows.1, Node v25.3.0, scratch root `SYNC_SCRATCH` = `C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/dca1-scratch` (inside no repo; every test checks). Each script is in `scripts/sync/test/` on branch `accs1/sync-build`.

## Files, and the claims each one carries

| File | Script | What it shows |
|---|---|---|
| `00-environment.txt` | (shell) | date, git and Node versions, branch and commit the final runs used, `core.autocrlf=true` (system), no global `core.hooksPath`, and each final run's exit code |
| `probe-git-internals.out.txt` | `probe-git-internals.mjs` | per commit mode, which hooks git runs, their arguments, `GIT_INDEX_FILE`'s name and the merge state: the basis of the bare-commit check (`next-index-*.lock` by path; `index` bare; **`index.lock` for `-a` and `-i`**), the amend check (`commit HEAD` only without a new message), `git merge` running `commit-msg`, and clean cherry-pick / revert / rebase running only `prepare-commit-msg`. Also: **a merge driver receives blob text** (LF-stored arrives LF under `autocrlf=true`; CRLF-stored arrives CRLF) |
| `ledger.test.out.txt` | `ledger.test.mjs` | T13, T15, F2's limit of 3 in-place corrections both ways, the merge rule (22 checks) |
| `driver.test.out.txt` | `driver.test.mjs` | the driver: LF and CRLF byte-exact unions, mixed endings, rewrite refused, real merges in LF, CRLF and `autocrlf=true` clones, T8, T12, and the prototype's CRLF defect as a control (20 checks) |
| `hooks.test.out.txt` | `hooks.test.mjs` | the drafted hooks in a scratch `Code/` shaped like the real one (four relative `core.hooksPath`, the team workspace absolute): in EACH of the five repos, commit by path passes, merge conclusion passes, bare / `-a` / `-i` / `--amend` refused, the amend gap asserted, ledger append and correction pass, rewrite refused, trailer refusals, rewrite + trailer passes, T7's cases refused, an unpushed rebase allowed, the control-character scan fires; ledger merges M1–M3; worktrees W1–W3 (**W3: a worktree outside `Code/` runs no hook; W2: nor does one nested inside `_evryn-meta`**) |
| `hooks.test.crlf.out.txt` | `hooks.test.mjs --crlf` | the same, with the hooks and scripts written CRLF (what `core.autocrlf=true` produces when the drafts land) |
| `hooks-failsafe.test.out.txt` | `hooks-failsafe.test.mjs` | each missing script refuses loudly naming path and bypass; `--no-verify` works for three hooks and **not** for `prepare-commit-msg`; a broken library refuses; **W4: a team-workspace worktree outside `Code/` does run the hooks** |
| `watch.test.out.txt` | `watch.test.mjs` | every Phase 3 §(ii) row with its message (R1–R11), dry-run no-change proof (R12), a held ledger lock never broken (R13), **locks held during a real merge against a concurrent `append-entry.mjs`: the appender waited, exited 0, no entry lost** (R14), the pidfile singleton (R15), merges through the drafted hooks (R16) |
| `watch-cycle-real-size.out.txt` | `watch.mjs --dry-run --once` | three dry-run cycles over scratch clones of the real `_evryn-meta` and `evryn-team-workspace`: 0.9–1.5 s each |
| `setup.test.out.txt` | `setup.test.mjs` | the setup script: exact keys, nothing else, a real merge through the configured driver, foreign values left alone, `--undo` exact, hooks reported (15 checks) |
| `t7-control.test.out.txt` | `t7-control.test.mjs` | T7-control with `git update-index --refresh` first and the status recorded: 6 of 6 rebases ran |
| `t7-control.no-refresh.out.txt` | `t7-control.test.mjs --no-refresh` | the same without the refresh (and without `git status`, which refreshes too): 6 of 6; Gate 0's flake did not reproduce |
| `attributes-check.out.txt` | `attributes-check.mjs` | the drafted ledger list against the real `evryn-team-workspace`'s tracked files: 1 + 11 + 5 + 11 = 28 files, none outside the list, none matched twice |
| `hooks-timing.out.txt` | `hooks-timing.mjs` | commit timings at real repo sizes under five hook sets, every run listed |
| `mutate.out.txt` | `mutate.mjs` | every mutation: the break applied in a sandbox copy, the guarding test run from the sandbox, and the checks that went red against a green baseline. **25 of 25 caught, run at `39c1d31e`** |
| `mutate.run1-invalid-watch-baseline.out.txt` | `mutate.mjs` (first run) | **INVALID, kept as a record:** the watcher's sandbox baseline was red (37 checks), so its 10 results prove nothing; fixed in `39c1d31e` and re-run above |

## How to re-run

`SYNC_SCRATCH=<a folder outside every repo> node scripts/sync/test/<script>` from the worktree root. Each test builds its own scratch repos and refuses to run without `SYNC_SCRATCH` or inside a git repo.

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
