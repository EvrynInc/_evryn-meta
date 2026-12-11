**QCA3's work trip: a light, fresh verify of exactly the eight fixes DCA3 built on the Sync Watcher.** The subject is branch `accs3/sync-verify` at `32861e1f` in your worktree. That is the tip of `accs3/sync-fix`, the branch Adm Soren signs: `scripts/sync/` (everything except `test/proven/`) and the evidence its builder cites. **Nothing you verify lands until the Admiral signs and Justin says so.**

**Read these first, whole, to each canary unless a range is given (line counts are a hypothesis; flag any difference).** They are what the work was supposed to be, and they supersede this message where they conflict, except for the isolation rules at the bottom:
1. **The builder's report,** in your worktree: `docs/sessions/crew/2026.12.10-dca3-fix-report.md` (107 lines), and its evidence `docs/sessions/crew/2026.12.10-dca3-fix-evidence/README.md` (18 lines). **Treat every claim in it as a claim to test, not a fact.**
2. **What the builder was asked to do:** `C:/Users/jbmcg/Evryn/Code/_evryn-meta-csoren1210/docs/sessions/crew/2026.12.10-accs3-dca3-work-trip.md` (82 lines).
3. **The review the fixes answer:** `C:/Users/jbmcg/Evryn/Code/_evryn-meta-csoren1210/docs/sessions/crew/2026.12.10-qca2-gate3-report.md` (271 lines). Its §7 holds the findings Q1–Q8 and C-a to C-d; its §8 holds the mutations QCA2 added. Its probes and raw outputs are in `…/2026.12.10-qca2-gate3-evidence/` beside it.
4. **The Admiral's rulings,** in the lane brief `C:/Users/jbmcg/Evryn/Code/evryn-team-workspace/shared/projects/product/2026/2026.12.10-sync-watcher-build/2026.12.10-sync-watcher-build-brief.md`, read-only for you: the entry headed `2026-12-10T20:20-0800 · Adm Soren 12.10-4 (…) · ADMIRAL'S RULING` (lines 586–604; the fix list, verbatim) and the `2026-12-10T21:02-0800` line beneath it (line 615; which branch he signs).
5. **The lane AC's judgment of the builder's case,** in the same lane brief: the entry headed `2026-12-11T06:20-0800 · ACCS4 (…) · CASE JUDGMENT` (lines 652–682). Its "For QCA3 to probe" list is below as leads. The re-runs it cites are in `C:/Users/jbmcg/Evryn/Code/_evryn-meta-csoren1210/docs/sessions/crew/2026.12.11-accs4-dca3-rerun-evidence/` (its `README.md` maps each file).
6. **The design of record:** `C:/Users/jbmcg/Evryn/Code/evryn-team-workspace/shared/projects/product/2026/2026.12.09-git-sync-design/2026.12.10-git-sync-design-phase-3.md` (111 lines).
7. **The estate's rule on rebasing, which Q1 touches:** `_evryn-meta/.claude/agents/ac.md`, the bullet headed `MERGE WITH --no-ff, AND NEVER SILENTLY REBASE A BRANCH THAT HAS BEEN PUSHED` (lines 809–817 when this was written).

**What the lane has read and run, so you can weigh this brief:**
- **ACCS5, who wrote this task, read whole:** every file above except the code. **Not read: the `scripts/sync/` code and tests themselves.** You hold all of it. **The lane AC who sends you this trip states its own reading in the message that sends it.**
- **Run by the lane, at `32861e1f`, on the laptop (git 2.52.0.windows.1, node v25.3.0):**
  - ACCS4 re-ran the seven suites plus `hooks.test.mjs --crlf`: 411 checks, 0 failed, plus 229 on `--crlf`;
  - ACCS4 started, and ACCS5 judged and committed, DCA3's mutation runner on an LF export and with `--crlf`: 46 of 46 caught on each, 9 of 9 baselines green in each, Q4's entry included;
  - QCA2's own ten mutations and its hooks probe, pointed at `32861e1f`: their results are in that evidence folder too.
- **You are the third independent reader of this code, and the first since the fixes.** Treat every factual claim in this brief, in the builder's report and in the code's comments as a LEAD. Say loudly and early if any of it is wrong. Where the lane is silent, assume it couldn't see it, not that it checked.

**Why this verify carries weight (blast radius):** once Justin lands the drafted hooks on `_evryn-meta` main, they run on **every commit in all five active repos on both machines**, because every clone points `core.hooksPath` at the one `_evryn-meta/.githooks` folder. A hook that refuses an honest commit blocks every seat estate-wide, and `prepare-commit-msg` can't be skipped by `--no-verify`. A hook or watcher check that passes a bad one fails silently. The watcher merges and pushes in the two shared main folders while seats are writing in them. **So weigh silent failures, false refusals of honest work, and a shared folder left mid-merge or rewritten above everything else.**

**The verify: exactly these eight items, no wider.** For each: fixed, partly fixed or not fixed, in your severity rubric, with what you RAN. Name anything the fix broke.
1. **Q1:** `prepare-commit-msg` lets a `git rebase -i` reword step through, keyed on the repository's own rebase state, not on `GIT_REFLOG_ACTION`; a plain `--amend` and a forged variable are still refused; ruling (a)'s "no git call, no other file" still holds; F4 (every `scripts/sync/hooks/` file gone) still holds.
2. **Q2:** the archive label is refused on merge commits, and the watcher's own merge of the other machine's sanctioned standup rewrite still passes.
3. **Q3:** the watcher's ledger gate (`origin/main..HEAD`, before merging and before pushing) escalates on a `--no-verify` shrink, a clean revert, a cherry-picked wipe and a `git am` rewrite, and never refuses a sanctioned standup or a clean merge. Check that the moved rule is the hook's rule (the builder's "moved unchanged" claim; the lane AC found the decision lines verbatim and the I/O rewritten into two adapters).
4. **Q4:** a refused `--switch-on` leaves a running watcher's on-file untouched.
5. **Q5:** a raced push is refused and the other commit survives; the static check catches every force form.
6. **Q6:** B1's reset when the repo is no longer behind is tested.
7. **Q7:** B2's 10% bound is pinned from above.
8. **The session-death probe's path:** changed in three places, nothing else in the file.

**For each item, at least one mutation of your own, beyond the builder's set,** in a sandbox copy, with a green baseline of the same test in the same run and the break proven applied. **Mutate the shape (a new caller, an alias, a sibling API), not only the existing code** (the Admiral's standing words for every reviewer in this lane). Two worth trying: drive the Q3 gate through a path the builder's tests don't use; and race two `--switch-on` calls at once for Q4. **Re-run the seven suites and `hooks.test.mjs --crlf` yourself,** from your CRLF worktree and from an LF export (`git -c core.autocrlf=false archive`), each in a fresh scratch folder, and sum your own evidence.

**Leads to probe, from the lane AC's reading (leads, not findings):**
1. Q1 on a linked worktree whose `.git` file ends in CRLF: does the hook keep a `\r`, miss the rebase folder and refuse every reword there? (It would fail closed, but stop every reword in that worktree.) And Q1 on the desktop's git, which nobody has measured: say so plainly.
2. Q1's stated consequence: a person's `--amend` during a stopped `edit` step, or during a stopped `git am`, passes. Confirm that is the whole of it.
3. Q3 on a git older than 2.40: `commitSource` reads attributes with `check-attr --source`. If that throws, the watcher turns it into "Unknown state: internal error", exit 3, every cycle: safe, but the watcher would never run. Establish what you can; label anything reasoned and not executed.
4. Q3's archive lookup in the watcher's adapter (`ls-tree`, blob id as the third field) against the hook's (`ls-files -s`, the second). Mutate the watcher's version.
5. Q3's cost when a machine is many commits ahead: the gate walks `origin/main..HEAD` every cycle. Measure it at a realistic size.
6. Q4 under a real race (two `--switch-on` started together), not only the sequential case.

**Deliverables:**
- **A report** at `docs/sessions/crew/2026.12.11-qca3-fix-verify-report.md` in your worktree, with a "how to use this" header and a truncation canary, and every run output it cites in `docs/sessions/crew/2026.12.11-qca3-fix-verify-evidence/` beside it, with a `README.md` mapping claims to files. It holds:
  - a verdict per item (fixed, partly fixed, not fixed), and **one overall verdict for signing `accs3/sync-fix` at `32861e1f`: GO, GO WITH FIXES or NO-GO;**
  - every new finding with its severity, its evidence file and a concrete fix;
  - each mutation you added, its proof it applied, its baseline and its result;
  - your answer to each lead;
  - what you could not establish;
  - anything you loaded beyond your list, one line on why.
- **Leave the report and evidence uncommitted in your worktree.** Your manual and team `CLAUDE.md` both say a QC subagent does not commit; the lane AC copies your files to its own branch byte-for-byte. List every file you wrote in your output.
- **Your chat output: short.** The report's path, the overall verdict, each item's verdict in one line, and your three most serious findings.

**Mutate only copies in scratch,** never the files in your worktree. Use fresh folders each time (`mktemp -d`), and set `SYNC_SCRATCH` to one; every test refuses to run without it. **Never `rm -rf`:** the permission check refuses it. **Measure your own context with `node C:/Users/jbmcg/Evryn/Code/_evryn-meta/scripts/context-size.mjs --agent <your agentId>`, never with no argument, which reports your host's session, not yours.** Near ~750K, bring the step in hand to a clean stop and return, with your figure and where things stand at the top of your output. **If anything here is wrong, internally inconsistent, or something you can't verify, STOP and tell your host before acting.** A contradiction you surface costs one message; one you resolve quietly costs a false record nobody knows is false. **Finish the whole task, not just the tractable part.** If you genuinely cannot finish something, do the rest and say plainly what is missing and why.
