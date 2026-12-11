# DCA4 F5 fix-trip evidence: what each file proves

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **How to use this:** every claim in `docs/sessions/crew/2026.12.11-dca4-f5-report.md` points at one of the files below. Each `.out.txt` is raw output, written by the run it names, and nothing in it was edited afterwards. Everything ran on the laptop (git 2.52.0.windows.1, node v25.3.0) against `accs3/sync-fix` at the code commit `201f428b`, from Fri 2026-12-11 10:41 PT. **The desktop's git is unmeasured.** Every mutation ran in a sandbox copy under a fresh `mktemp -d`. Nothing in the worktree was mutated. Scripts are in `probes/`.

| File | What it is | Claims it carries |
|---|---|---|
| `00-environment.txt` | Time, git and node versions, branch, tip, and the LF export's folder | which trees the runs used |
| `probes/run-suites.sh` | Runs the seven suites plus `hooks.test.mjs --crlf` from a tree, each in a fresh `SYNC_SCRATCH` | how the suite files were made |
| `suites-crlf-worktree-exit-codes.txt`, `suite-crlf-worktree-<name>.out.txt` | The eight runs from this worktree, made all-CRLF first (`git ls-files --eol scripts/sync`: 34 of 34 `i/lf w/crlf`; 505 CR bytes in `watch.mjs`) | 430 passed, 0 failed, plus 245/0 on `--crlf` |
| `suites-lf-export-exit-codes.txt`, `suite-lf-export-<name>.out.txt` | The same eight from an LF export (`git -c core.autocrlf=false archive 201f428b scripts`; 34 files under `scripts/sync`, 0 CR bytes, counted with node) | 430 passed, 0 failed, plus 245/0 on `--crlf` |
| `mutate-lf.out.txt` | `mutate.mjs` run from the LF export, so every sandbox is LF: all 52 mutations, the baselines in the same run | every mutation caught on LF copies |
| `mutate-crlf.out.txt` | `mutate.mjs --crlf` from the worktree: every sandbox file rewritten CRLF | every mutation caught on CRLF copies |
| `mutate-exit-codes.txt` | Exit code and finish time of the two full mutation runs | which runs finished |
| `mutate-trial-six-new-before-commit.out.txt` | **A trial, kept as a record, not as proof:** the six new mutations alone, run from the worktree before the commit, while four files were LF on disk | that the six went red before I committed; the full runs above are the proof |
| `qca3-q1-probe-at-201f428b.out.txt` | QCA3's `probes/qca3-q1-probe.mjs` (read from her evidence folder, unchanged), pointed at this worktree's draft | P2b now passes (F2); P6 and P7 now refused (F5); every other row as before |
| `probes/dca4-flows-probe.mjs`, `dca4-flows-probe.out.txt` | The narrowed draft as the only hook, behind a wrapper that logs the arguments git hands it. **A:** honest flows that must still complete (apply-backend rebase clean and conflicted, `git am` clean and `-3` conflicted, merge-backend conflict then `--continue`, `rebase -i --root` reword, a reword on a detached HEAD). **B:** what the narrowing leaves open. **C:** what it now refuses, plus what `git status` and `git rebase --abort` say about an empty `rebase-merge/` | the report's §2 (what passes, what is refused, and that no honest flow needs `rebase-apply/`) |
| `sibling-bare-commit-exemption.out.txt` | `scripts/sync/hooks/refuse-bare-commit.sh` alone as a scratch repo's pre-commit, a bare `git commit -m` with another file staged: no folder, an empty `rebase-apply/`, an empty `rebase-merge/` | the report's §1.2: the bare-commit check's folder-only exemption (refused with no folder, passes with either empty folder) |

**Two ad-hoc reads are not kept as files.** Before building, I ran one scratch command (output in my transcript only) that listed `rebase-merge/` from inside a reword step's `prepare-commit-msg` (it held `head-name`, `onto`, `interactive` and the rest), listed it at a **non-interactive** merge-backend conflict stop (`interactive` is there too), and ran `git status`, `git rebase --abort` and `--continue` on an empty `rebase-merge/`. The `git status` and `--abort` reads are repeated in `dca4-flows-probe.out.txt` (C4); `--continue` (same warning, exit 1) and the two listings are not, and they are the only evidence for the report's §1.1 point that `interactive` cannot tell a reword from other stops.

**One probe run is not kept.** The first run of `dca4-flows-probe.mjs` failed only its A7 row, and that was a defect in the probe: it rebased `HEAD~2` in a repo with two commits (`fatal: invalid upstream 'HEAD~2'`). I fixed the row to `HEAD~1` and re-ran it. The output above is from the run after that fix.

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
