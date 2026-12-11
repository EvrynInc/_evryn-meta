# DCA3 fix-trip evidence: what each file proves

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **How to use this:** every claim in `docs/sessions/crew/2026.12.10-dca3-fix-report.md` points at one of the files below. Each `.out.txt` is raw output, written by the run it names; nothing in them was edited. Runs were on this laptop: git 2.52.0.windows.1, node v25.3.0 (`00-environment.txt`). **The desktop's git is unmeasured.**

| File | What it is | Claims it carries |
|---|---|---|
| `00-environment.txt` | Time, git and node versions, the commit tested (`2f1996dd`), line endings: the worktree is CRLF on disk, the LF export has 0 CR bytes | which trees the runs used |
| `suites-exit-codes.txt` | One line per suite: exit code, its fresh `SYNC_SCRATCH`, its summary line | the per-suite counts and the total |
| `suite-<name>.out.txt` | Full output of each of the seven suites, plus `suite-hooks-crlf.out.txt` (`hooks.test.mjs --crlf`) | every PASS line the report cites (Q1-Q7 rows) |
| `mutate-crlf.out.txt` | `mutate.mjs --crlf` from the worktree at `8489a6e8`: every sandbox file rewritten CRLF | the mutations on CRLF copies, baselines green in the same run (45 of 46; the 46th is Q4, below) |
| `mutate-lf.out.txt` | `mutate.mjs` run from an LF export of `8489a6e8` (`git -c core.autocrlf=false archive`), so its sandboxes are LF | the mutations on LF copies, baselines green in the same run |
| `mutate-lf-q4.out.txt`, `mutate-crlf-q4.out.txt` | `Q4-switch-written-before-pidfile` alone, at `6b4ca2cf`, LF and CRLF, each with a green watch baseline | Q4's mutation caught (the full runs could not apply it; report §3) |
| `mutate-crlf.run1-stopped-hook-amend-fragile.out.txt`, `mutate-lf.run1-stopped-at-2f1996dd.out.txt` | Two runs stopped part-way, **kept as a record, NOT proof** | the test fragility fixed in `8489a6e8` |
| `probes/dca3-q1-probe.mjs`, `dca3-q1-probe.out.txt` | The drafted `prepare-commit-msg` as the only hook, in scratch repos: reword (main checkout and linked worktree), a person's amend during a stopped `edit` step, a plain amend, a forged `GIT_REFLOG_ACTION`, a hand-made `.git/rebase-merge` | Q1's behaviour, including the two consequences the report states |

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
