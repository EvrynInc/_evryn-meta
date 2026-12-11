# ACCS4's re-run of DCA3's fix trip: what each file is, and how to re-run it

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **How to use this:** every file here except this README is raw output written by the run it names, against `accs3/sync-fix` at `32861e1f` (worktree `_evryn-meta-accs3-dc`), on the laptop: git 2.52.0.windows.1, node v25.3.0, Fri 2026-12-11 from 06:10 PT. The judgment that cites them is the lane Log entry headed `2026-12-11T06:20-0800 · ACCS4`. **The mutation and probe runs were still writing when ACCS4 packed out; the job running them dies with ACCS4's session, so a file that stops mid-way did not finish.** Read each file's summary line, and re-run only an unfinished one.

| File | What it is |
|---|---|
| `00-environment.txt` | date, the commit tested, git and node versions, the DC worktree's uncommitted-file count (0) |
| `suites-exit-codes.txt` | one line per suite: exit code and its fresh `SYNC_SCRATCH` |
| `suite-<name>.out.txt` | each of the seven suites' full output, plus `suite-hooks-crlf.out.txt` (`hooks.test.mjs --crlf`). Result: 411 passed, 0 failed, plus 229 on `--crlf` |
| `lf-export.txt` | where the LF export of `32861e1f` was written (a `mktemp -d` folder under `/tmp`) and its CR-byte count (0 expected) |
| `mutate-lf.out.txt` | DCA3's `mutate.mjs` run from the LF export (LF sandboxes) |
| `mutate-crlf.out.txt` | DCA3's `mutate.mjs --crlf` run from the DC worktree (CRLF sandboxes) |
| `qca2-mutate-at-32861e1f.out.txt` | QCA2's own ten mutations (`docs/sessions/crew/2026.12.10-qca2-gate3-evidence/probes/qca2-mutate.mjs`) against the LF export |
| `qca2-hooks-probe-at-32861e1f.out.txt` | QCA2's hooks probe (`…/probes/qca2-hooks-probe.mjs`) against the LF export's test folder |
| `mutate-exit-codes.txt` | exit code and finish time of each of the four runs above |

**To re-run, from the `_evryn-meta-csoren1210` worktree** (every run needs a fresh `SYNC_SCRATCH` outside any repo; never `cd` into another worktree):

```bash
E=docs/sessions/crew/2026.12.11-accs4-dca3-rerun-evidence
T=../_evryn-meta-accs3-dc/scripts/sync/test
# a suite (name = ledger | driver | setup | hooks | hooks-failsafe | watch | t7-control):
S=$(mktemp -d); SYNC_SCRATCH=$S node $T/<name>.test.mjs > $E/suite-<name>.out.txt 2>&1
# the LF export, then each mutation run:
X=$(mktemp -d); git -C ../_evryn-meta-accs3-dc -c core.autocrlf=false archive 32861e1f scripts | tar -x -C $X
S=$(mktemp -d); SYNC_SCRATCH=$S node $X/scripts/sync/test/mutate.mjs > $E/mutate-lf.out.txt 2>&1
S=$(mktemp -d); SYNC_SCRATCH=$S node $T/mutate.mjs --crlf > $E/mutate-crlf.out.txt 2>&1
P=docs/sessions/crew/2026.12.10-qca2-gate3-evidence/probes
S=$(mktemp -d); SYNC_SCRATCH=$S node $P/qca2-mutate.mjs $X/scripts > $E/qca2-mutate-at-32861e1f.out.txt 2>&1
S=$(mktemp -d); SYNC_SCRATCH=$S node $P/qca2-hooks-probe.mjs $X/scripts/sync/test > $E/qca2-hooks-probe-at-32861e1f.out.txt 2>&1
```

Each mutation run took ~1 minute per mutation here (8 of 46 in the first ~9 minutes), so a full runner is roughly 45–60 minutes. Run the two runners in parallel, as ACCS4 did.

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
