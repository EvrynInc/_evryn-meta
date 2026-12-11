**QCA2's work trip: an independent re-verification of Gate 3 of the Sync Watcher build.** The subject is branch `accs2/sync-reverify` at `28cf353c` in your worktree, which is DCA1's Gate 3 tip of `accs1/sync-build`: `scripts/sync/` (everything except `test/proven/`) and the evidence it cites.

**Read these first, whole, to each canary.** They are what the work was supposed to be, and they supersede this message where they conflict, except for the isolation rules at the bottom:
1. `C:/Users/jbmcg/Evryn/Code/_evryn-meta-accs1-qc/docs/sessions/crew/2026.12.10-qca1-gate2-report.md` (238 lines; branch `accs1/sync-review`, `e9bb5129`): QCA1's Gate 2 review. Its findings (B1–B4, N1–N10, C1–C6) are what Gate 3 was meant to fix. Its evidence folder is beside it; open any probe you need.
2. `docs/sessions/crew/2026.12.10-dca1-gate3-report.md` in your worktree (97 lines) and its `docs/sessions/crew/2026.12.10-dca1-gate3-evidence/README.md`: **the builder's own account of the fixes. Treat every claim in it as a claim to test, not a fact.**
3. `C:/Users/jbmcg/Evryn/Code/_evryn-meta-csoren1210/docs/sessions/crew/2026.12.10-accs1-dca1-gate3-fix-trip.md` (63 lines): exactly what the builder was asked to fix.
4. The lane brief, `evryn-team-workspace/shared/projects/product/2026/2026.12.10-sync-watcher-build/2026.12.10-sync-watcher-build-brief.md`: read its `## Log` from the entry headed `2026-12-10T16:45-0800 · ACCS1 (…), recording for Adm Soren 12.10-2 · RULINGS` to the end. That span holds the Admiral's rulings (a)–(e), his amendment to (c) and his N4 ruling, verbatim. Read-only for you.
5. `evryn-team-workspace/shared/projects/product/2026/2026.12.09-git-sync-design/2026.12.10-git-sync-design-phase-3.md` (full, 111 lines), the design of record; and `…/2026.12.09-git-sync-design-phase-2.md` lines 76–114 (§7: F2, F3, F4).
6. `_evryn-meta/.claude/agents/ac.md` lines 809–817: the estate's rule on rebasing (pushed versus unpushed), which `pre-rebase` enforces.

**What I (ACCS2, the conductor) have read and run, so you can weigh this brief:**
- **Read whole:** every file above, the builder's Gate 1 report, the protocol draft, and three of the code files (`prepare-commit-msg.draft`, `session-death-probe.md`, and the header and messages of `watch.mjs`). **Not read:** the rest of the code, the tests and the builder's evidence files.
- **Run myself:** the seven suites from `28cf353c` in a fresh scratch folder: 372 checks, 0 failures, plus `hooks.test.mjs --crlf` 211, also green. The builder's report says 383; its own evidence sums to 372, so I read that as arithmetic. I did not re-run its mutations. I am re-measuring hook timings myself; leave those out.
- **You are the second independent reader of this code, and the first since the fixes.** Treat every factual claim in this brief, in the builder's report and in the code's comments as a LEAD. Say loudly and early if any of it is wrong. Where I'm silent, assume I couldn't see it, not that I checked.

**Why this review carries unusual weight (blast radius):** once Justin lands the drafted hooks on `_evryn-meta` main, they run on **every commit in all five active repos on both machines**, because every clone points `core.hooksPath` at the one `_evryn-meta/.githooks` folder. A hook that refuses a legitimate commit blocks every seat estate-wide, and `prepare-commit-msg` can't be skipped by `--no-verify`. A hook that passes a bad one fails silently. The watcher runs merges and pushes in the two shared main folders while seats are writing in them. **So weigh silent failures, false refusals of honest work, and a shared folder left mid-merge or rewritten above everything else.**

**The review:**
1. **Every Gate 3 item, against QCA1's finding and the fix trip, in your severity rubric:**
   - the Admiral's (a) (the amend check inline in `prepare-commit-msg`; this also closes B4);
   - (c) as amended;
   - (e) (year-agnostic ledger patterns; re-check them against `git ls-files` in the real `evryn-team-workspace`, read-only);
   - B1, B2, B3 (i) and (ii), N1, N2, N3, N5, N6, N7, C1–C6;
   - the `--switch-on` flag.
   For each one: fixed, partly fixed or not fixed, with your evidence. Name anything the fix broke.
2. **The Admiral's required tests for (c), his words:** *"Two things the Gate 3 tests must show: (1) an archive equal to an OLDER version doesn't pass; (2) an archive copy outside shared/current-state/archive/ doesn't pass."* Confirm both by running them yourself, not only by reading the builder's test. Then try to break the rule's shape: an archive of a different file; an archive that matches HEAD's version on another branch; a rename into `archive/`; the archive added in an earlier commit, then deleted before the rewrite; CRLF on either side.
3. **The builder's two departures from QCA1's suggested fixes, each judged with your own evidence:**
   - **B2:** a character rule (append at the line's end, or change ≤3 characters or ≤10% of the line) replaced QCA1's metrics, which the builder showed don't refuse QCA1's own P6 shape. Does it refuse every P6 shape, keep T15 green, and still let honest corrections through? Find a loss it lets through, if one exists.
   - **N6:** the cherry-pick exemption is narrowed to the picked commit's own files, and revert has no exemption at all, because "unmerged entries" would trap every seat concluding a resolved conflict. Is that right on this git (2.52.0.windows.1)? Can a staged sweep still ride a cherry-pick conclusion?
4. **Re-run every suite and the builder's mutation runner yourself, in scratch.** Confirm the "35 of 35 on LF and on CRLF sandboxes" claim and that each baseline is really green. Your checkout is CRLF on disk (`core.autocrlf=true`), so the runner's line-ending-proofing gets a real test; say whether it held.
5. 🔴 **The Admiral's standing words for every reviewer in this lane, verbatim:** *"mutate the *shape* (a new caller, an alias, a sibling API), not only the existing code; and write every run output your report cites into `docs/sessions/crew/<report>-evidence/` on the branch."* Here that means `docs/sessions/crew/2026.12.10-qca2-gate3-evidence/`. Start from whatever QCA1's probes reached that a fix touched, and go wider.
6. **The fail-safe direction, again, since the hooks changed:** each hook when its script is missing, throws, or meets a git version or index file name it doesn't recognise. Above all, check that the inline `prepare-commit-msg` blocks no merge, cherry-pick or rebase step with all of `scripts/sync/hooks/` gone.

**Deliverables:**
- **A report** at `docs/sessions/crew/2026.12.10-qca2-gate3-report.md` and its evidence folder, both committed on `accs2/sync-reverify` by path. It holds:
  - a verdict per piece (watcher, driver, hooks and drafts, setup), each GO, GO WITH FIXES or NO-GO;
  - each Gate 3 item's status;
  - every new finding with its severity, its evidence file and a concrete fix;
  - the mutations you added and what each showed;
  - what you could not establish;
  - anything you loaded beyond your list, one line on why.
- **Your chat output: short.** The report's path, its commit SHA, the four verdicts, and your three most serious findings, in one line each.

**Mutate only copies in scratch,** never the files in your worktree. Use fresh folders each time (`mktemp -d`), and set `SYNC_SCRATCH` to one; every test refuses to run without it. **Never `rm -rf`:** the permission check refuses it. **Measure your own context with `node ../_evryn-meta/scripts/context-size.mjs --agent <your agentId>`, never with no argument, which reports my session, not yours** (your load trip's run did exactly that). Near ~750K, bring the step in hand to a clean stop and return, with your figure and where things stand at the top of your output. **If anything I've given you is wrong, internally inconsistent, or something you can't verify, STOP and tell me before acting.** A contradiction you surface costs one message; one you resolve quietly costs a false record nobody knows is false. **Finish the whole task, not just the tractable part.** If you genuinely cannot finish something, do the rest and say plainly what is missing and why.
