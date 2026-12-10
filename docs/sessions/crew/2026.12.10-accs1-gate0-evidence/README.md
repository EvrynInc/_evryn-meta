# Gate 0 evidence: the proven tests, re-run in scratch repos

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** the outputs ACCS1 cites for Gate 0 of the Sync Watcher build, the re-run of the design's proven tests before anything is built. Every file here is raw output written by the run itself; this README is the only hand-written file. Run Thu 2026-12-10 14:55–15:00 PT, git 2.52.0.windows.1, from the copies in `scripts/sync/test/proven/` (provenance and the one change to each are in each script's header comment). Scratch root `SYNC_SCRATCH` = this session's job tmp (`~/.claude/jobs/5bd1606e/tmp/sync-scratch`), which `git rev-parse` confirms is inside no repo.

## Files

- `00-environment.txt`: date, git version, scratch root, and each script's exit code for the first full run.
- `t1-5.out.txt`, `t6-11.out.txt`, `t12-13.out.txt`, `t14-15.out.txt`, `t16.out.txt`: the first full run, one file per script.
- `t6-11.repeat5.txt`: `t6-11.sh` run five more times, to measure the two failures in the first table.

## Results against Phase 3 §(iii)'s list of tests that still carry the design

| Test | Result |
|---|---|
| T1 commit by path; T1-control | PASS |
| T2 bare commit refused; T2-control | PASS. The hook saw `GIT_INDEX_FILE=…/.git/next-index-<pid>.lock` for a commit by path, and `.git/index` for a bare commit. The T2 rule rests on that temporary file name, which is git's internal behaviour, not a documented interface. |
| T3, T4, T5 | PASS |
| T7 `pre-rebase` refuses (rebase; `pull --rebase`) | PASS in all 6 runs |
| **T7-control** (without the hook, the rebase runs) | 🟡 **FLAKY: failed in 4 of 6 runs** with `cannot rebase: You have unstaged changes`. A debug copy that ran `git status` and `git diff` just before the step passed, with an empty status. **Likely an index-refresh race on this machine, not a hook defect.** The build's version of this control should run `git update-index --refresh` first and record the status it saw. |
| T8, T8-control, T9 | PASS |
| T11-control (a stale lock blocks commits) | PASS |
| **T11** (a lock older than 2 minutes, with no `git.exe` running, is cleared) | 🔴 **Failed in 2 of 6 runs, with `running=1` and `running=4`.** **This is a design finding, not a flake:** the check counts `git.exe` processes across the whole machine (`tasklist`). On a machine running many seats, VS Code and watchers, some git process is almost always running, so a rule of "stale only when no `git.exe` is running" would rarely fire. Phase 3 §(ii)'s stale-lock row inherits that condition. **For the builder:** key the escalation on the lock's age in this repo alone, and put the machine-wide `git.exe` count in the message as context. The watcher never deletes the lock, so a false escalation costs one look by a seat. |
| T12, T13 and its two controls | PASS |
| T15 and its two controls | PASS |
| T16 and its four controls | PASS |
| *(dropped by Phase 3, run anyway because they share scripts)* T6, T10, T14 | PASS |

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
