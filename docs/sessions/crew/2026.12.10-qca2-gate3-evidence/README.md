# Gate 3 re-verification evidence (QCA2)

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** the raw outputs that QCA2's report (`docs/sessions/crew/2026.12.10-qca2-gate3-report.md`) cites, plus the probe scripts that produced them.
> - Every `.out.txt` file was written by its run, with stdout and stderr redirected. This README is the only hand-written file.
> - Runs took place Thu 2026-12-10, 19:19 to ~20:00 PT, on git 2.52.0.windows.1 and node v25.3.0. The subject was `accs2/sync-reverify` at `28cf353c`.
> - The scratch root was `C:/Users/jbmcg/AppData/Local/Temp/tmp.dIX6vLeEky`, outside every repo, with a fresh `mktemp -d` folder for each run.
> - **Two source trees were used:**
>   - this CRLF worktree (`crlf-worktree-*`);
>   - an LF export made with `git -c core.autocrlf=false archive 28cf353c scripts` (`lf-export-*`).
> - The real `evryn-team-workspace` was only read, with `git ls-files` and `git show`.

| File | Script | What it shows |
|---|---|---|
| `crlf-worktree-exit-codes.txt`, `lf-export-exit-codes.txt` | `probes/run-all.sh` | every suite's exit code, for each tree |
| `crlf-worktree-{ledger,driver,setup,hooks,hooks-failsafe,watch,t7-control,hooks-crlf}.out.txt`, and the same names prefixed `lf-export-` | the seven `*.test.mjs` suites, plus `hooks.test.mjs --crlf` | 372 checks, 0 failed, from each tree; `--crlf` 211 from each |
| `crlf-worktree-mutate.out.txt`, `lf-export-mutate.out.txt` | the builder's `mutate.mjs` | the builder's 35 mutations on CRLF copies (worktree) and LF copies (export), each against a same-run baseline |
| `attributes-check.out.txt` | `attributes-check.mjs` | (e) against the real workspace: 28 files, none outside the list; synthetic 2027 paths |
| `real-ledgers-eol.out.txt` | (shell, read-only) | all real ledgers are stored LF |
| `qca2-hooks-probe.out.txt` | `probes/qca2-hooks-probe.mjs` (run 3) | A: the Admiral's two (c) tests. B: the rule's shape. C: revert, cherry-pick and rebase -i siblings, plus the fail-safe direction. D: the N6 sweep |
| `qca2-hooks-probe.run1-crashed-at-B3.out.txt`, `qca2-hooks-probe.run2-similar-rebuilds-and-crash-at-C5.out.txt` | the same probe | **NOT proofs, kept as the record:** two probe defects (the target folder was missing for `git mv`; rebuilds that resembled each other line by line) |
| `qca2-reword-env-probe.out.txt` | `probes/qca2-reword-env-probe.sh` | what `prepare-commit-msg` sees for reword, squash and a user's `--amend` (`GIT_REFLOG_ACTION`); plus QCA1's two B2 metrics computed on the P6 lines |
| `qca2-merge-archive-probe.out.txt` | `probes/qca2-merge-archive-probe.mjs` | Q2: a labelled merge resolution passes with an archive of one parent |
| `qca2-switch-probe.out.txt` | `probes/qca2-switch-probe.mjs` | Q4: a refused `--switch-on` rewrites the running watcher's on-file |
| `qca2-watch-probe.out.txt` | `probes/qca2-watch-probe.mjs` | W1: an incoming rename (safe, counted; the reason is imprecise). W2: a raced push keeps the other commit |
| `qca2-b2-probe.out.txt`, `qca2-b2-breakdown.out.txt` | `probes/qca2-b2-probe.mjs`, `probes/qca2-b2-breakdown.mjs` | B2 on real ledger text (8,987 neighbouring pairs; 331 spacer losses, 1 substantive), plus constructed losses and an honest edit |
| `qca2-nonascii-probe.out.txt` | `probes/qca2-nonascii-probe.mjs` | QCA1's P5.6–P5.8, re-aimed at a non-ASCII name that (e) matches |
| `qca2-mutate.out.txt` | `probes/qca2-mutate.mjs` | QCA2's 10 mutations, each with proof it applied and a same-run baseline |
| `qca1-probe-rerun-*.out.txt`, `qca1-probe-rerun-exit-codes.txt` | `qca1-probes/p*.mjs` (QCA1's scripts, copied unchanged from `_evryn-meta-accs1-qc` at `e9bb5129`) | QCA1's Gate 2 probes against the Gate 3 code. A failing "FINDING CHECK" means the finding no longer reproduces |

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
