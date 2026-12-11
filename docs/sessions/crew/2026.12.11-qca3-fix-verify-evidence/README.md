# QCA3 fix-verify evidence: what each file proves

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **How to use this:** every claim in `docs/sessions/crew/2026.12.11-qca3-fix-verify-report.md` points at one of the files below. Each `.out.txt` is raw output written by the run it names; none was edited after the run. Everything ran on the laptop (git 2.52.0.windows.1, node v25.3.0) against `accs3/sync-verify` at `32861e1f`, from Fri 2026-12-11 07:53 PT. **The desktop's git is unmeasured.** Every mutation ran in a sandbox copy under a fresh `mktemp -d`; nothing in the worktree was mutated. Scripts are in `probes/`; each takes the folder it tests as an argument, so it can be re-run against any copy.

| File | What it is | Claims it carries |
|---|---|---|
| `00-environment.txt` | time, git and node versions, the commit, the branch, the LF export's folder | which trees the runs used |
| `probes/run-suites.sh` | runs the seven suites plus `hooks.test.mjs --crlf`, each in a fresh `SYNC_SCRATCH` | how the suite files were made |
| `suites-crlf-worktree-exit-codes.txt`, `suite-crlf-worktree-<name>.out.txt` | the eight runs from this CRLF worktree (`i/lf w/crlf`, 505 CR bytes in `watch.mjs`) | 411 passed, 0 failed, plus 229/0 on `--crlf` |
| `suites-lf-export-exit-codes.txt`, `suite-lf-export-<name>.out.txt` | the same eight from an LF export (`git -c core.autocrlf=false archive 32861e1f scripts`, 0 CR bytes in 34 files) | 411 passed, 0 failed, plus 229/0 on `--crlf` |
| `probes/qca3-q1-probe.mjs`, `qca3-q1-probe.out.txt` | the drafted `prepare-commit-msg` alone, in scratch repos: what `GIT_DIR` git hands the hook (P1), a CRLF `.git` file (P2, P2b, P2c), a relative gitdir (P3), per-worktree state (P4), the consequences (P5–P8), a caller's `GIT_DIR` (P9) | Q1 and leads 1 and 2 |
| `qca3-q1-probe.run1-P5-probe-defect.out.txt` | the first Q1 probe run, **kept as a record, not proof**: its P5 amended with the conflict unresolved, which git refuses before any hook runs | the probe defect, fixed in the next run |
| `qca3-q1-probe.run2-P5-P6-amend-m-defect.out.txt` | the second Q1 probe run, **kept as a record, not proof**: P5 and P6 amended with `-m`, which reaches the hook as `message` and so passed by the known H4 gap, not by the rebase pass. **My own mutation `Q1-rebase-apply-dropped` exposed it** (its P6 row stayed green) | the probe defect, fixed in `qca3-q1-probe.out.txt` (`--amend --no-edit`) |
| `qca3-watch-probe.run1-W1-W10.out.txt` | the first watcher probe run, rows W1–W10 only (W11 and W12 were added after it) | superseded by `qca3-watch-probe.out.txt`, same results on the shared rows |
| `qca3-mutate-lf-rerun2.out.txt` | `Q1-rebase-apply-dropped` against the corrected Q1 probe, and `Q5-lease-through-a-constant` with its runner entry fixed (the first run's entry kept its own anchor text, so the applied-proof rightly refused it) | those two mutations' real results |
| `probes/qca3-watch-probe.mjs`, `qca3-watch-probe.out.txt` | the watcher on paths the builder's watch suite does not use: Q2 via the gate (W1), the gate's repair advice (W2), range (W3), plumbing (W4), a lane merge (W5), working-tree attributes (W6), archive outside its folder (W7), an older archive (W8), the known limit in one commit (W9), the Q4 race (W10), Q6's merge-commit shape (W11), the real standup order (W12) | Q2, Q3, Q4, Q6; leads 4 and 6; finding F1 |
| `probes/qca3-gate-cost.mjs`, `qca3-gate-cost.out.txt` | the gate's time at 10, 50 and 200 commits ahead, ledger and non-ledger commits | lead 5 |
| `probes/qca3-old-git-sim.mjs`, `qca3-old-git-sim.out.txt` | a sandbox whose `check-attr --source` is renamed so git rejects it, as a git older than 2.40 would: **simulated, not a real old git** | lead 3 |
| `qca3-q3-check-attr-source-version.txt` | this git's own 2.40.0 release note (read, lines 36–40) and `git check-attr -h` | lead 3: `--source` arrived in 2.40 |
| `qca3-q3-moved-rule.diff.txt` | `diff -w` of the old hook's `main()` at `28cf353c` against `checkLedgerCommit` at `32861e1f` | Q3's "moved unchanged" |
| `probes/qca3-probe-path-check.mjs`, `qca3-probe-path-check.out.txt` | every heartbeat path in `session-death-probe.md`: count, equality, no job-tmp path left; then a `git grep` for `.claude/jobs` at the tip **with its control at `28cf353c` (3 hits)**, and the file's `numstat` (3/3) | item 8 |
| `probes/qca3-mutate.mjs`, `qca3-mutate-lf.out.txt` | my 20 mutations (main run), each with its applied-proof, the baselines of every check in the same run, and its prediction: 24 checks as predicted, 3 not (each explained in the report §3), 1 not applied (my runner entry; re-run in `rerun2`) | every mutation in the report §3 |
| `qca3-mutate-exit-codes.txt` | exit code and finish time of the mutation and cost runs | which runs finished |

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
