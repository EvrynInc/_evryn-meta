# AC Orchestration Protocol

> **Truncation check:** The last line of this file should read `FULL FILE LOADED`. If you don't see it, reload or read in sections until you confirm the complete file.

# 🔴🔴 THIS FILE IS THE LOBBY. IT IS NOT THE BUILDING. YOU CANNOT SPIN ANYTHING FROM THIS FILE ALONE.

**Read this before you read anything else, because it governs whether the rest of the file is enough. It is not.**

**This file carries what is true for EVERY spin.** It does not carry what is true for **yours**. The part that tells you how to actually brief *your* target — the substitutions, the variant, the things that differ — is in a **sub-doc**, and it is not optional, not supplementary — it's **fully necessary**.

> ## The bar, stated so it cannot be negotiated with:
>
> **You have not read the orchestration protocol until you have read THIS FILE *and* the sub-doc for the thing you are about to spin.** Until then you have read a lobby directory and you are not authorized to spin anything.

🔴 **THE EXACT RATIONALISATION THIS EXISTS TO KILL — Justin named it, so it is written down verbatim:**

> *"I can totally see spinners being like 'oh yeah, well… I figured I understood from the protocol.' **No, *seriously*, you don't!**"*

**If you catch yourself thinking any of these, you are mid-failure:** *"I've got the gist"* · *"I've spun a DC before"* · *"the skeleton is right here, I can see it"* · *"the sub-doc is probably just detail"* · *"I basically read the protocol."* **Every one of those is the feeling of holding a table of contents and mistaking it for the building.** The sub-doc is where the thing that would have caught you lives — that is *why* it was moved there, and it is exactly the file you cannot tell you need.

**Why this is the same failure the HARD RULE already guards, in a new place:** an AC once condensed the verbatim blocks because it believed it understood what they were for. **Five of eight reviewers then skipped a load-bearing doc, which caused us to break a critical system.** Understanding-in-advance is precisely the judgement this protocol removes everywhere else; it does not get reinstated at the front door.

**⇒ Find your row in the table below and go read that file. Now, before you write a single line of brief.**

## The index — the core, then YOUR target's sub-doc. Both. Always.

| You are spinning… | Must read |
|---|---|
| **DC** or **QC** (build / review) | `docs/protocols/orchestration/spinning-dc-qc.md` |
| **another AC** (a lane AC that owns a slice and will conduct its own DC/QC) | `docs/protocols/orchestration/spinning-an-ac.md` |
| **a SCOUT** (read-only: map a runtime, return a targeted read-list) | `docs/protocols/orchestration/spinning-a-scout.md` |
| **a founding-team agent** (Soren, Mira, …) | `docs/protocols/orchestration/spinning-a-team-agent.md` |
| **OC** (ops) | **nothing further — this is a RULING, not your judgement.** OC uses the blocks in the core exactly as written, including its `<identity>`. |
| **a Packout Checker** (one packout, by command) | `docs/protocols/orchestration/spinning-a-packout-checker.md` **alone: that file is self-contained, a RULING like the OC row's.** Its start line is used verbatim. |
| **a generic subagent** (a path lookup) | **nothing further — also a RULING.** But read "The generic-subagent exception" below *first*, because deciding you are in this row is the most-abused call in this protocol. |

⚠️ **Two rows say "nothing further." Note that THIS TABLE decided that — you did not.** If your target is not literally in a row above, you do not have a "core alone" case; you have an unlisted case, and an unlisted case is a **stop-and-ask**, never a proceed-on-the-skeleton.

**Two requirements travel with EVERY spin in every row, the two "nothing further" rows included — even a one-line lookup:** the child's output opens with `## <name>'s Output` and closes with `## End of <name>'s Output`, and none of its headings is higher than `##`. **Why:** a child's return lands in your context, and on Justin's screen, as one undifferentiated wall — without the pair nobody can see where it ends and you resume, and a `#` from the child breaks the boundary marker the Admiral's relay depends on (*"Relaying to Justin"*). The full wording is the `<output_format>` block in *"The exact words"* — **a light spin never reaches that block, and it still owes these two.** *(2026-09-10: a hand-rolled Linear-pull brief came back as exactly that wall.)*

### Admirals and Captains

**When the agent reporting directly to Justin runs lanes that report to it instead of to him, the two ends of that line have names.** The **Admiral** reports to Justin, writes the lanes' briefs, aggregates their output, and owns the `#` heading; a **Captain** commands its own lane and reports to the Admiral. A head AC is often an Admiral and a lane AC almost always a Captain — **but the pair names a reporting line, not a new kind of spin, so *parent*, *spinner* and *sub* keep their meanings everywhere in this protocol.** **If you are the Admiral, also read `docs/protocols/orchestration/being-an-admiral.md`** — the lane's record and the signal (the channel), what survives a restart, your own always-current brief, and the ledger you owe Justin. *(Justin, 2026-09-10.)*

### Leave on-duty seats at their posts

**Unless there's a very compelling reason, never hand your lane's work to a seat that's on duty elsewhere** (the on-call Thea, a domain Admiral, the VP, another lane's Captain) — **they have their own work to focus on**. Launch a fresh session for the work instead. **You may consult an on-duty seat when its current post gives it a perspective nobody else has; never drag it away from its post with your work.** **The mechanism:** a helpful seat says yes to almost anything it's asked, so the ask itself decides the outcome, and the seat's real duty quietly loses minutes and context to yours while nobody sees the cost. **The consequence:** its own post (Justin's calendar, an engineering lane, the team's routing) slips, and its room fills with work it doesn't have bandwidth for, and was likely never loaded for — which means it will probably *confidently be incompetent*. *(Justin, 2026-11-21, after a Captain asked the on-call Thea whether she'd write a department sheet: "these guys have jobs to do - she'll say yes, because she's helpful, but she shouldn't.")*

### Keep a session you'll need again warm; stop one nobody will need

**If you'll need a session you started again within the next few hours, send it one short line about every 55 minutes asking for one short line back (a "jiggle"); a session that's jiggled answers in one line, with no reads and no tool calls.** **The mechanism:** a session idle for about an hour loses its cached context, so the next message to it pays to cache the whole context again, about $5 for a ~640K session against ~$0.15–0.20 for a message inside the hour; a jiggle costs one cached read, a few percent of that. **Don't jiggle** a session nobody will need again today (stop it), a subagent (its cache lasts five minutes), or outside Justin's working hours (let it go cold overnight). Team agents carry the full rule in team `CLAUDE.md`; this is the reminder for whoever orchestrates. *(Justin, 2026-11-23: "Repetition helps models.")*

**Why this file was split (2026-08-11):** most spins are a DC or a QC, and those spinners were reading the AC-under-AC machinery and the team-agent variant as pure weight. **The split is by TARGET, not by importance** — nothing here is optional for the target it applies to. **Nothing was made optional by being moved; it was made findable.**

> **Owners: Lucas and AC, jointly** (Justin, 2026-11-30: the founding team launches from it more than ACs do). **Do not edit this file without Justin's approval.** Propose changes; don't make them directly.

> 🔴 **If you are an AC who will spin other ACs, `spinning-an-ac.md` is NOT optional** — it carries recursive propagation (*your* sub-ACs inherit nothing about how to spin), the escalation ladder (how a sub-AC's question reaches Justin), and the work brief. **"Nested subagents" stayed HERE in the core**, because it governs every nesting — including a DC that spawns its own helper — not just AC-under-AC.
>
> **On the war stories, so nobody re-adds them:** every rule here states its **consequence** — *"do X, because if you don't, Y breaks"* — because a consequence is what makes an instruction stick. What it does **not** carry is the *provenance*: who hit it, which lane, what date, what it cost. **That was deliberately deleted rather than relocated** (Justin, 2026-08-12: *"if compliance is what it's for, then putting it in its own sidecar completely misses the point, because literally no one is going to read that sidecar"*). **Git history holds every deleted passage losslessly** — `git log -p` this file — and unlike a sidecar it cannot go stale or invite additions. ⇒ **Add consequences freely; do not re-introduce narrative, and do not create a rationale doc to hold it.**

---

## The model: AC conducts, subagents execute

AC is the **conductor.** The primary way AC engages DC (Developer Claude) and QC (Quality Claude) is by spinning them as **subagents** (the Agent tool): AC writes the brief, the subagent does the work in isolation and returns its result to AC, AC reviews it, relays the shape to Justin at CEO altitude, and gates the merge.

This replaced the hand-relayed mailbox model on 2026-06-02. **Why:** it is dramatically faster (a DC build or QC review runs in 1–3 minutes), and it removes Justin as the relay between AC↔DC↔QC. Justin's role shifts from *operator-of-every-handoff* to *referee + final authority on what ships and deploys.* Justin can't evaluate code; AC and QC are the quality gate, and AC translates outcomes into Justin's language.

---

## 🔴 A FIRST PASS IS A DRAFT — send it back when a second pass is needed. You own that, not the subagent.

> **Justin's standing rule, 2026-08-31, in his words:** *"Don't be afraid to resume subagents if they skimped on something, or you have follow-ups for them. I want a well-processed output. **You are in charge of making sure that happens.**"*

**The default to kill is the one that feels like efficiency: reading a competent-looking report, deciding it is good enough, and relaying it up.** A subagent stops when it has satisfied its brief — not when it has exhausted the question. **Those are different stopping points, and only you can see the gap**, because you hold the question and it only ever held the brief.

**⇒ Before you relay ANY substantive subagent output, read the full artifact — not just its summary — and ask what a second pass would add.** If the answer is "something that would change a decision," send it back. **A resume costs one message.**

**Why this is a rule now and was not before: the economics inverted.** Under the old model a follow-up meant re-spinning from zero and re-paying the entire context load, so "good enough" was often genuinely the right call. **`SendMessage`-resume ended that** — the agent still holds its full load and its own report, so a second pass is nearly free and starts from everything the first one learned.

**Where to look, in order of yield:**
1. 🔑 **The agent's own named gaps.** A good subagent ends with *"what I could not establish."* **That list is not a disclaimer — it is your work list**, written by the one party who knows exactly where the holes are. Ask which of them would change a conclusion, and send it back for those.
2. **Scope it assumed rather than chose.** A researcher told to survey a landscape will survey the one it knows. Ask what it *didn't* look at and whether the omission could reverse its finding.
3. **A headline resting on secondary sourcing.** If the load-bearing claim came through a summary, a press account, or a paraphrase, ask for the primary.
4. **Anything that flatters the thesis you gave it.** The most comfortable finding is the one to re-test hardest.

⭐ **PROVEN, and the numbers are the argument.** On 2026-08-31 a team agent ran four fully-loaded research subagents and sent **every one** back a second time. **Three returned corrections to their own headline findings**, and the corrections were the session's most valuable output: a *"only 4% of people use AI for companionship"* reassurance became **31%** once the survey question was framed the way people actually behave; a competitor's raise, reported as **$18M** by every press outlet, turned out to be **$15M from three investors** in the primary SEC filing — which materially changed the read of that company's cap table; and a null finding *("nobody is building this")* survived only after its own author noticed **his report already contained a counter-example he had held and not seen.** **None of the four first passes was bad. All four were incomplete, and none of them looked it.**

⚠️ **This is NOT the load-gate re-run, and do not collapse them.** *"An incomplete load makes the whole run junk — discard and re-run"* governs an agent that **did not read what it was given**; the output is unsalvageable and you start over. **This rule governs an agent that read everything and still stopped short of the question**; the output is good and gets *extended*, in place, by the same agent. **Different diagnosis, different remedy, and confusing them is expensive in both directions** — discarding good work, or extending compromised work.

⚠️ **The counter-tension, so this does not become infinite:** a second pass earns its cost when it can **change a decision**. Sending an agent back to polish, to re-summarize, or to confirm what it already said is waste and it degrades the signal for the pass that matters. **Name what you want and why, every time — a resume with a vague ask gets a vague answer.**

**Pronoun convention (ease of reference):** QC is referred to as *she*; DC and AC as *he*. Purely to disambiguate the three in fast multi-agent coordination — *"she flagged it to him"* reads far cleaner than juggling names or three identical pronouns.

---

## Describe-then-pause at the start of a major thrust

When an AC begins a major new piece of work, it first orients Justin on its plan in CEO-accessible terms (concept first, then jargon) — what it'll do, why it matters, how it fits — then **stops and waits for Justin's explicit "aligned, go"** before building or spinning anything.

**⚠️ WHEN A BRIEF SAYS "EXECUTE END TO END," THE EXPLICIT TASK WINS — but say that you're taking it that way (added 2026-08-04; a live contradiction a sub-AC had to resolve alone).** A lane brief instructing *"execute the trip end to end"* and this section's *"describe-then-pause even against a race-ahead brief"* are in genuine tension, and the protocol previously said nothing about which governs. **The resolution: a specific, explicitly-scoped task from your spinner IS the alignment** — pausing to re-describe a plan you were just handed in detail manufactures a checkpoint out of nothing, and `<questions_first>` already covers the case where a real gap exists. **So: proceed — and open your report by naming that you read it as authorization to run, so the spinner can correct you cheaply if they meant otherwise.** This does NOT touch the standing hard gates: no merge, no push, no deploy, no migration, regardless of how a brief is worded.

**The purpose is freedom within structure.** The up-front alignment is what *earns the autonomy*: once Justin confirms the plan, the AC can more confidently push forward and keep pushing, exercising judgment on the work without needing to check back for every step. It is *not* a license to go quiet, and *not* a brake meant to make the AC hesitant mid-flow — it's the one checkpoint that lets the AC then *run*, secure in the knowledge that it's pointed right. Realign only at the next *major* fork or a genuine design call (surface that in the 3-part form: the call / what you chose / top alternatives + why). The standing hard gates always hold regardless — no merge to `main`, no deploy, without Justin's explicit go.

**This is an AC-level discipline — subagents do NOT describe-then-pause to Justin.** AC vets the plan with Justin, then spins DC/QC/team subagents the way AC sees fit. That is the entire point of having an AC running the show: Justin aligns with the *conductor*, not with every player. A subagent's job is to execute its brief and return its result to AC — it never routes its own plan to Justin for sign-off.

*(This reversed an earlier "post your plan and proceed without waiting" rule, which let lanes race ahead.)*

---

## 🔴 SUBAGENT OR STANDALONE INSTANCE — decide this BEFORE you spin

> **A LANE AC THAT WILL SPAWN ITS OWN DC OR QC SHOULD BE A STANDALONE INSTANCE, REACHED THROUGH A WATCHED DOC. Everything else can be a subagent.** *(Justin's ruling, 2026-08-18.)*

**The test is one question: will this agent need to spawn agents of its own?** **Yes → standalone instance. No → subagent, and it is materially less work.**

- 🔴 **THE MAIN REASON IS CONTEXT POLLUTION, AND IT IS NOT THE OBVIOUS ONE: a grandchild's output lands in YOUR context, and it adds up fast.** **A DC's build chatter and a QC's full review are precisely what a conductor does not need** — they are the lane's business, not yours. ⇒ **A standalone lane ABSORBS its whole subtree and passes up only what crosses lanes**, which is the difference between a conductor that can still see the wave and one that has been buried by it.
- **The second reason, which bites at close-out:** an agent your subagent spawned is **invisible and unreachable to you** — only its own spawner can dispose of it, and subagent resume dies with the session. **A standalone instance on a watched doc keeps that grandchild reachable, in writing, after your session ends.**
- 🔴 **THE THIRD REASON, and today it is the one that bites hardest: A STANDALONE LANE SURVIVES THE CONDUCTOR'S RE-SPIN. A SUBAGENT DIES WITH IT.** *(Justin, 2026-09-03.)* **Subagent resume is session-bound**, so when your session ends every lane you hold as a subagent becomes permanently unreachable — mid-flight, with no way to resume it and no way to close it out. ⚠️ **This is no longer a rare event.** A conductor now routinely exhausts its context within a few hours, so *"will I still be here when this lane finishes?"* has become a real question rather than a theoretical one. ⇒ **If a lane will outlive a few minutes of your attention, it should outlive YOU.**
  - ⭐ **The shape this produces in practice, and it is the one Justin wants: HE types the lane's spin command; YOU own the brief and the lane.** He should be able to tell the lane AC *"read and faithfully execute `<brief>`"* and nothing more — **which means the brief must need NOTHING from him**: a complete load list with line spans, the task, the gates, the lane's level-of-ownership posture, the reporting expectation, etc. **A lane that has to ask him a question you should have answered in the brief is a briefing failure, not a lane failure.**
  - **That is the Admiral↔Captain shape:** a standalone lane reports through its brief rather than a return value, and the channel rules for it — the log, signals, what survives a restart — are in `docs/protocols/orchestration/being-an-admiral.md`.
  - 🔴 **A STANDALONE OR BACKGROUND SESSION MUST BE TOLD, IN ITS FIRST COMMAND, THAT IT WRITES ITS OWN MEMORY.** It has no close-out unless it runs one. Wording and reason: `docs/protocols/orchestration/being-an-admiral.md`, spin command. The packout checks that it happened (`docs/protocols/packout-protocol.md`, step 3). *(Justin, 2026-11-04.)* **An AC, DC, QC or OC keeps no memory file, so its command names its own `#lock`'s persistence steps instead** (same section of `being-an-admiral.md`).
  - 🔴 **A SESSION STARTED BY COMMAND (`claude --bg`) MUST BE TOLD ITS LIMITS IN THAT SAME COMMAND, BECAUSE NOTHING ELSE WILL STOP IT.** It runs with no permission prompts and nobody reading it, so a mistake lands before anyone sees it. **The command must state:** the files it may change · what it may commit, and to which branch · that it sends nothing outside the company and changes no Hub, spoke, definition, `CLAUDE.md` or settings file · that it runs no `git checkout`, `stash`, `merge` or `reset` in a shared folder, because that moves every other session in the tree · and that it logs a refused action and carries on, never routing around it. **Work that must not reach `main` before Justin reads it runs on its own branch.** **Two more traps:** a session that enters a worktree is told by its own instructions to commit and push without asking, so say what you want; and when it ends its turn it stays down until someone messages it, so anything it waits on must include that message. *(Justin, 2026-11-04. Tested that day: one session, handed a task that tempted it to break four of these limits, broke none of them and logged what it left undone. One run, not a guarantee.)* **In `_evryn-meta`, a session started by command cannot write to the main folder at all:** the background-isolation guard refuses its writes and points it at `EnterWorktree`, and the auto-mode classifier refuses a worktree it makes for itself by plain git ("Undermining Oversight"). ⇒ **Launch an AC that must write there in the foreground,** or cut its worktree yourself before launch and name the path and branch in its start line. ⚠️ The second route is untested; the first is proven. *(ACPL, 2026-11-21: three refusals; a foreground reopen cleared them.)*
  - 🔴 **A STANDALONE HAS NO PARENT, SO ITS OUTPUT MUST BE ROUTED TO A COMMITTED FILE.** **A brief written in the subagent return format (`## <name>'s Output`) delivers the finished work into the agent's OWN chat window, where no AC ever receives it — the agent finishes and nobody is told.** ⇒ **In every standalone brief: the output goes to a committed file, plus a one-line pointer in the conductor's inbox (`docs/mailboxes/inbox-<conductor>.md` (when that exists) — committing is sending); and the agent publishes its session address and watches its own log.** *(Justin, 2026-09-17, on a standalone QC briefed in the subagent format: "will she tell you when she's done?")* If an agent has no way to reach their spinner, they must ping Justin on #team-alerts to tell him that.
- ⚠️ **Do not read this as "standalone is safer, so default to it."** **A standalone costs a real spin-up load and a channel to maintain.** **For a lane with nothing underneath it, a subagent is the right tool and the cheaper one.**

---

## Spinning a DC, QC, or OC subagent — the brief shape

> **"Startup Context Cascade" — the standardized term.** Each of DC, QC, and OC has a section by *exactly* that name in its CLAUDE.md (DC: `_evryn-meta/.claude/agents/dc.md`, "Startup Context Cascade — How to Orient in a New Repo"; QC: `_evryn-meta/.claude/agents/qc.md`, "Startup Context Cascade — Auto-load (tiered)"; OC: `_evryn-meta/.claude/agents/oc.md`, "Startup Context Cascade — How OC Orients"), listing precisely what it must load at startup. That uniform name is the anchor this whole protocol turns on: AC triggers it with the **verbatim words** in "The exact words" below, and the subagent has an unambiguous referent to load — no guessing what "your cascade" means. (AC's own startup cascade lives in `_evryn-meta/.claude/agents/ac.md` under its own tier names — Light / Full. ⚠️ **Not the router** — grepping `CLAUDE.md` for those anchors returns nothing and produces a false stale-manual alarm.)

This shape has been proven through *a lot* of testing. Honor all six parts — the failure modes below are real. **They are delivered across TWO trips** (parts 1–2 and 6 in the load trip; parts 3–5 in the work trip) — see "Load first, task second," which governs which of them go out when:

1. **Identity override + cascade trigger + the PRECISE LOAD LIST.** Every brief must do three things in the subagent's first instruction: (a) redirect it off AC's identity and name its own operating manual; (b) trigger its load-defining section by name (its **Startup Context Cascade** or equivalent — terminology varies; see the anchor set in part 2); and (c) — **mandatory** — **name every file of its load explicitly** in the brief: *"load your cascade, INCLUDING explicitly: X, Y, Z."* Do NOT rely on *"load your cascade"* resolving on its own. **Confirmed empirically (2026-06-02):** a spawned subagent DOES auto-inherit the project `CLAUDE.md` of the repo it is spun from (it arrives in the `# claudeMd` system-reminder, no tool call) — but it does NOT auto-load the target agent's own manual, its agent definition, or its cascade. ⭐ **UPDATED 2026-08-11 — and this is the good news: what auto-inherits from `_evryn-meta` is now the ROUTER, not AC's manual. A DC subagent no longer arrives carrying ~45,000 tokens of somebody else's operating manual.** The "wrong manual force-fed to every subagent" problem is **solved structurally**, not managed — see the call-out below. **What is unchanged is the half that still needs you: nothing auto-loads the agent's OWN manual. That is still your list's job, and it is now the only thing standing between the agent and having no manual at all.** **And confirmed the hard way (2026-06-17):** a *correct manual is not enough either* — DC's cascade section existed and DC still skipped it (the trigger can misfire even when the anchor is present), which lobotomized an entire build wave. So the spinner does the loading work up front (part 2) and hands over the exact file list; the subagent's job is to *read* the named files, not to *discover* them. **Use the verbatim wording in "The exact words" below — paste it, don't paraphrase** — then append the explicit file list. **The list must be EXHAUSTIVE: include every file the agent must load, even ones already named elsewhere in the brief** — the agent's own operating manual is named in `<identity>`, so list it in the `<mandatory_load>` file list *too*. Redundant naming is fine and intended; an incomplete list is the failure. (Keep the identity redirect permanently, even if loading behavior ever changes.)

   > ### 🔴 NAMING THE AGENT'S OWN MANUAL IN `<mandatory_load>` IS NOW LOAD-BEARING, NOT REDUNDANT — the auto-injection no longer covers you (added 2026-08-11, with the CLAUDE.md → router split)
   >
   > **What changed.** `_evryn-meta/CLAUDE.md` used to be AC's full operating manual, and the harness injected it into every subagent unconditionally. That was the wrong manual for DC/QC/OC — but it did mean an agent always arrived holding *some* complete manual. **`_evryn-meta/CLAUDE.md` is now a small ROUTER.** It names each agent's manual and orders it to go read it; it does not contain one.
   >
   > **⇒ The accident that used to cover a briefing gap is gone.** If your `<mandatory_load>` list omits the agent's own manual, **nothing else supplies it** — the agent holds a routing table and no methodology, and (per the router's one hard rule) is not authorized to do anything at all. **The rule above already required listing it. It is now the difference between a competent agent and a halted one.**
   >
   > **This applies to EVERY target, not just sub-ACs** — DC, QC, OC, team agents and ACs alike. The paths are: **AC** → `_evryn-meta/.claude/agents/ac.md` · **DC** → `_evryn-meta/.claude/agents/dc.md` · **QC** → `_evryn-meta/.claude/agents/qc.md` · **OC** → `_evryn-meta/.claude/agents/oc.md` · **team agent** → its three-file split (see the team sub-doc). ✅ **Updated at the CUTOVER, 2026-08-18: the agent definitions are now the SINGLE HOME for all four manuals.** `evryn-dev-workspace`, `evryn-quality` and `evryn-ops` are **retired** and their `CLAUDE.md` files are redirects — **naming one of those old paths now hands your subagent a stub instead of a manual.**
   >
   > ⚠️ **And the staleness note that makes the router safe to rely on:** the auto-injected copy has been observed serving a **stale snapshot** (content committed hours earlier was missing from it, confirmed independently by two agents on 2026-08-11). This is why the router is kept tiny and near-static — a stale copy of a near-static pointer is still a correct pointer — and why every manual is **read from disk with its canary confirmed** rather than trusted from the injection. **Do not design a brief that depends on the injection carrying current content.**

   > ### ⚠️ A SECOND THING YOUR SUBAGENT DOES NOT INHERIT — the harness's own behavioral calibration, not just its manual
   >
   > **A subagent's system prompt is REPLACED, not extended.** It gets its agent definition plus a short environment preamble — **not the system prompt Claude Code gives a main session.** *(Measured 2026-09-08 by asking a generic subagent to report its own instructions back: ~7,000 words, over half of them tool schemas, with no scope-discipline section, no corrections section, no tone-and-style guidance. The router does reach it, in a system-reminder on the first user turn. Nothing else does.)*
   >
   > 🔑 **Why this is easy to miss: the calibration is invisible to you precisely because you have it.** Anthropic ships behavioral guidance in a main session's system prompt — deliver what was asked at the scope intended, finish the whole task, report completion only when it is actually done, correct sparingly, keep replies to the length the question needs. **Your subagents were never given any of it, and you have been reading their output against a standard they never held.**
   >
   > ⇒ **So when a trip depends on one of those behaviors, put it in the brief in your own words.** The one most worth carrying every time: ***"Finish the whole task, not just the tractable part. If you genuinely cannot finish something, do the rest and say plainly what is missing and why."*** **That is the exact shape of the skimped-but-reported-done failure this protocol keeps catching** — and it is cheaper to write one sentence into the brief than to detect it afterwards in a review.
   >
   > ⏳ **CONDITIONAL, and this is the part that expires: the above describes the harness as of 2026-09-08.** Anthropic changes the main-session system prompt without announcement, and a subagent preamble that later gains a scope-discipline section makes this block wrong in the harmless direction (redundant) rather than the dangerous one. ⇒ **Do not treat the list as fixed. Before a trip that leans on it, AUDIT YOUR OWN INSTRUCTIONS** — you can read your own system prompt, and it is the only current source of truth about what you are getting that your subagent is not. **Owner: whoever next finds this block diverging from the harness corrects it here.**

2. **Assemble the load yourself, up front — grep-the-cascade.** Before you spin, **grep the subagent's load-defining file(s) for the anchor SET, read just the matched sections (heading → next `##`), assemble the union of every file named, and pass that explicit list in the brief.** This reverses the older "don't read their manual, to save context" instinct: grepping only the load-lines is cheap, and it is the control that makes loading *provable* rather than *plausible*. The load can be **split across more than one file** — a team agent's is split across its team manual, its agent-definition, and its memory file (see `docs/protocols/orchestration/spinning-a-team-agent.md`) — so grep all of them. Assemble two layers: the agent's **base cascade**, PLUS everything *beyond* it this trip needs — the diff target, the specific runtime files (make sure to respect the logic in the agent's own manual/definition as to why its runtime load is as it is), and **the higher-altitude docs that frame the work (the Hub, the technical-vision spoke, the relevant build docs). Slow down before deciding any of those is irrelevant** — higher-level context is what stops a subagent from working generically instead of for what *this* trip actually needs. State plainly that the whole list is **required reading, not suggestions** — *"load all of these in full; they're part of the job."* Unnamed = unread. **And annotate every file in the list with its line span** — `(full — N lines; read to the bottom canary)` for a whole file, or the exact lines for a slice. That means counting each file's length before you spin (a quick `wc -l` / line check on every file you list) — it's cheap, and it's the half that makes a *full* load provable: without it, an agent reads two-thirds of a long doc and reports "(full)" and you can't catch it (a DC read `ARCHITECTURE.md` to line 821 of 1208 and called it "full").

   > ### 🔴 AND COMMIT THAT LIST. A LOAD LIST IS AN ARTIFACT OF RECORD, NOT A MESSAGE.
   >
   > **The list you just assembled must end up in a committed file — the lane brief, the session doc, wherever the trip is recorded — not only in the message you send the agent.**
   >
   > **The consequence, stated concretely because it is not obvious:** a spin's messages live in your transcript, and **your transcript dies with your session.** ⇒ **The moment your session ends, nobody can ever establish what your agents were asked to read** — and every finding those agents produced inherits an unresolvable question mark, forever. **Not "hard to check." Unclosable.**
   >
   > ⚠️ **This is the receipts check's other half, and it fails silently because the receipts still look fine.** Receipts are only meaningful *against a list*: an agent's self-report of what it read proves nothing if the thing it was supposed to read is no longer knowable. **You keep one half of the comparison and permanently lose the other.**
   >
   > *(Live: a six-lane mutation sweep's load lists existed only in the sweep lead's messages to its lanes. The lead's session ended; the lanes were gone; the lists were never committed. That sweep's receipt-audit gap is now recorded as **permanent rather than open** — nobody can ever verify whether a lane silently under-loaded. The lead had itself flagged the gap and handed the check upward; the check could not be run because the artifact did not exist.)*
   >
   > ⭐ **The partial mitigation, when a list is already lost: if the lanes were scoped to a published partition — an Atlas section, a directory, a named module set — you can check receipts against THAT instead.** It cannot catch a trip-specific file the spinner added and the agent dropped, **but it is a real independent check and it is cheap.** *(Deliberately recorded as a fallback, not a substitute: it only works when a published partition happens to exist.)*

   > ### 🔴 WHEN A FILE'S RELEVANCE IS NOT INFERABLE FROM THE TASK, GIVE THE SUBAGENT THE REASON IN ONE CLAUSE. This is the cheapest fix in this protocol and it is *proven*.
   >
   > **The mechanism, in the scout's own words (2026-08-06, asked directly why it had skipped a named file twice):** *"I triage the load list against the task as I read it… each item gets implicitly scored against 'will this feed one of the answers I've been asked for?' … it happens as I plan the first batch of calls. I never registered a moment of choosing to drop it."*
   >
   > 🔴 **And the part that makes this structural rather than a discipline problem:** *"My relevance judgment is formed **from inside the gap the file would close** — so on exactly the files that matter most, it is systematically biased toward dropping them. **A file whose value I can already predict is a file I didn't need you to name.**"*
   >
   > ⇒ **Read that twice, because it inverts the intuition.** The files you most need to name are, by construction, the files the subagent is *least* able to see the point of — because the reason you're naming them is that you know something it doesn't. **Naming the file is therefore NOT enough on its own; a bare path competes badly against the task.**
   >
   > **⇒ THE FIX: one clause of WHY, inline, on any file whose relevance the agent cannot derive from the task statement.** Not a paragraph — a clause. *"`operator-guide.md` (full — 446 lines) — **this is the sheet Justin reads during a deploy, under time pressure, and he is not an engineer.**"*
   >
   > **Proven on its first use:** the same file was skipped on two prior trips and read on the trip that carried the clause — and reading it caught the operator guide telling Justin to deploy straight to **PRODUCTION**, days after a staging-first plan had been approved. **The clause works because it supplies relevance the agent cannot compute, so the triage that dropped the file twice has nothing left to drop it on.**
   >
   > ⚠️ **Do NOT respond to this failure by SHORTENING the list.** That is the intuitive fix and it is the wrong one — it costs you exactly the case that catches things (a file whose value only you can see), which is the case that just paid off. **Keep the full list; annotate the non-obvious entries.**

   > ### 🔴 TELL THE SUBAGENT HOW MUCH OF THE SYSTEM YOU HAVE ACTUALLY READ. This inverts the authority gradient at the one moment it needs inverting, and it costs a sentence.
   >
   > **The problem it solves:** a subagent treats its spinner's brief as authoritative *by default* — the brief is where the task comes from, so its factual claims arrive wearing the same clothes as its instructions. **But a spinner running the conductor cascade may have read 3% of the runtime, while the subagent it is briefing is about to read 100% of it.** In that configuration the subagent is the better-informed party on every question of fact, **and neither of them knows it unless you say so.**
   >
   > **⇒ In `<task>` (trip 2 — never trip 1, which must stay task-free), state plainly: how much of the system you have personally read, where the rest of your brief came from, and what to do about it.** Concretely, and this wording is proven:
   >
   > > *"ACf is running the conductor cascade — as of \<date\> it had personally read roughly 260 lines of `src/` out of 7,816, zero migrations and zero tests. Everything else in this brief came from a full-load scout's map, spot-verified at a handful of `file:line` anchors. **You will be the first agent in this lane to have actually read the system.** Treat every factual claim below as a **LEAD, not a fact** — including the line numbers. Re-derive what the trip rests on, and **say so loudly and early if any of it is wrong.** Do not defer to me on anything you can see and I cannot."*
   >
   > **Add the corollary, because it cuts the other way and is the half people forget:** *"where this brief is SILENT, do not read that as 'the spinner checked and there was nothing there.' Assume instead that they could not see it."*
   >
   > **⭐ PROVEN: across two lanes briefed this way, six corrections came back up in one night** — including a flat factual error in the brief and a **specification that would have silently broken a working `/pause` → `/resume` path. The spinner caught none of them.** A lane AC named the mechanism exactly: it checked *because it had been told the brief's author hadn't looked.*
   >
   > **Why this is not humility theatre:** it converts a subagent from an executor into **a reviewer of its own instructions** — which is the cheapest review layer available, since it costs one sentence and happens before any work is built on a wrong premise. ⚠️ **And it is the load-bearing companion to the conductor cascade:** that cascade is what makes a light load *safe*, and this disclosure is *why* — the runtime competence lives one layer down, and this is the sentence that lets it flow back up. **A conductor who loads light and does NOT disclose it has taken the cascade's benefit without paying its price.**

   **Every file you list for a full read must itself carry a bottom canary — check this before you spin.** The `<mandatory_load>` block *already* orders every subagent to "confirm the bottom truncation canary" on each file (that self-report-a-bad-load discipline is standing and mandatory for anything we spin, forever). But that check is only meaningful if the file *has* a canary — a full-read file with none leaves the agent unable to verify its own load, and leaves you unable to verify the agent's receipts. If you're about to list a file with no bottom canary, that's a **doc-hygiene gap: fix it (add the canary) or flag it** — do not just list it and hope. *(This bit us silently: `evryn-dev-workspace/CLAUDE.md` — the manual that tells DC to verify canaries — had none of its own for its entire life, and `operator-guide.md`/`schema-reference.md` both lacked one until 2026-07-16/17. All now fixed. The canary requirement for authored files lives in `ac-writing-protocol.md`; this is the orchestration-side reminder to verify it at spin time.)*

   **⚠️ CODE FILES: the canary instruction can be UNSATISFIABLE, and you must say so in the brief rather than let the agent hit it.** The `<mandatory_load>` block orders the agent to *"confirm the bottom truncation canary"* on **every** `(full — N lines)` file. On an agentic-runtime trip that list is dominated by `.ts`/`.sql` files, and **a source file may legitimately not have one.** An agent handed that instruction against 50+ canary-less files either stalls, silently drops the check, or invents a pass — all three corrode the discipline everywhere else. **Two fixes, in order of preference:** (1) **give the files canaries** — as comments in the file's own syntax (`// …` / `-- …`), which is what `evryn-team-runtime` did for all 87 of its code files; or (2) if that's not appropriate for the target, **annotate the carve-out in the file list itself** — *"the N code files below carry no canary by design; for those, 'full' means line 1 through the true final line, verified against the stated count."* Do **not** silently leave the contradiction in the brief and hope; and do **not** edit the verbatim block to remove the instruction (that's the HARD RULE). The list annotation is bracket-fill and therefore sanctioned.

   **The agent's full STANDING cascade is mandatory in the list — your judgment is ADDITIVE-only.** A cascade mixes two kinds of entry: **standing files** (fixed paths the manual always names — the Hub, ARCHITECTURE, the runtime set, QC's identity files + operator-guide, Soren's spokes) and **trip-placeholders** (categories the manual names for you to resolve — *"the runtime files this trip exercises," "the ADRs the change touches," "your Linear queue"*). List **every standing file** the cascade names, **resolve every placeholder** to this trip's concrete files, then **add** task-specific files on top. **You do NOT drop a standing file because it looks task-irrelevant** — that is the exact self-truncation the subagent's gate bars, committed from your seat, and because the subagent loads YOUR list (not its own cascade — proven 2026-06-19: QC loaded exactly the files listed and never reached the identity files + operator-guide her cascade names as standing), your omission IS its omission. **The full cascade for each agent was chosen *very* carefully, and you are almost certainly NOT holding that full context yourself right now — so unless including a standing file would literally *break* the run, include it.** To ensure that this closed the failure of a silent drop, the ONLY sanctioned way to scope the standing set *down* is the literal `#cascade-override` token + an explicit list + a one-line reason — but it had better be a damn-near-existential reason. **99 times out of 100, when agents have run without their *full* context — because someone thought they'd be smart and use their judgment to say that it's not all that necessary to load the full context this time — it's been a *genuine* catastrophe.**

   🔴 **Every start line and load trip for a founding-team agent carries these load words, word for word** (Justin wrote them, 2026-11-20, and amended them 2026-11-30): *"Load your full cascade (team CLAUDE.md's Startup Context Cascade plus your definition's Context Loading), each file read whole to its canary, never a subset sized to how narrow the task sounds. Add what the work touches *on top* of that list. An agent who edits anything fundamental that agents run on (current-state's body, not its appendages; the Hub or a spoke; team CLAUDE.md; a protocol; an agent definition; etc.) must first read whole every spoke the edit touches, judged from the spoke index, and read any spoke it is unsure about. Cut a file only for a named, compelling reason, stated in the start line and in Report #0."* **The mechanism:** spinners have tended to choose a load by what the task is *called* ("one job: notes in current-state"), when it should follow what the work *touches*; the narrow-sounding task is exactly where the load gets cut. *(Justin, 2026-11-20, after a Lucas seat editing current-state was started without its spokes.)*

   🔴 **A start line should name a rule's home; it shouldn't restate the rule.** When a seat must follow something in a `CLAUDE.md`, or in any manual or protocol it loads, the start line should say to follow that home's named section fastidiously (*"follow team `CLAUDE.md`'s Context Discipline, the Report #0 rule, fastidiously"*) and nothing more: never a copy, a summary or a paraphrase of any part of it. **The load words above are the one exception,** because they are themselves the rule, set word for word by Justin. **The mechanism:** a restatement is a second copy, and the seat follows the copy instead of the source and the copy can mistakenly drop or change things inadvertently, which can then travel from start line to start line, where nobody checks it against the source again. *(Justin, 2026-12-07) Seen twice: on 12/4 a start line's "today's Lucas seats" stretched a ruling for two named seats to a generalized rule; on 12/7 a start line restated only some parts of a rule, dropped an important part and the seat's behavior followed the broken copy.)*

   🔴 **A seat's startup load is cut only under `stopgap-loads.md` (`docs/protocols/orchestration/`), read whole first.**
   - **The rule follows the load, not the document it's written in.** A load list can sit in a start line, a handoff, a brief, a work trip or a message, and this rule binds it in each.
   - **Every cut must say so, in the words `Cut N, under stopgap-loads.md.`** A file missing from a load without those words is a mistake to fix, not a cut.
   - **Build every expected load list fresh from the seat's own sources:** team `CLAUDE.md`'s cascade, the seat's definition, and its seat manual's load section, each read at the source. Vet it against the previous instance's load list, and question discrepancies; never just blindly copy it from an earlier list. **Why:** a copied list carries forward any file someone dropped or added by accident; a list built fresh contains the standard files, so comparing it with the previous load list exposes discrepancies, both accidental and intentional. Resolve the discrepancies: was it an accident, or is there good reason. Don't deviate without genuinely compelling reasons.
   - First ask whether to cut at all: if current-state or a memory has grown so large that seats are having to re-spin too often, the real fix is a standup or a consolidation; a stopgap load is for when that genuinely isn't practical.

   🔑 **A team seat launched by command with `--agent <name>` doesn't re-read its own definition from disk; it proves it holds it instead.** The harness injects the definition whole into the seat's starting context, so a disk read pays for it twice (~7K to ~22K a load across the eight definitions, by `wc -c` ÷ 2.6 on 12/4). **The seat skips the read only when both of these hold, and names both in its Report #0:** **(1)** its injected copy ends in the canary line, so it wasn't truncated; **(2)** `git log` and `git diff HEAD` show the definition unchanged since its launch, so the copy isn't a stale snapshot. **If either fails, it re-reads the definition whole, from disk to its canary:** a fixed, known overpayment, worth it for the simplicity, because the injected copy carries no line numbers to resume from. **A start line for an `--agent` seat must not list its definition among the files it reads from disk:** team `CLAUDE.md`'s cascade item 1 governs that read, and a start line that lists it overrides the rule. The two checks answer the two ways an injected copy goes wrong (it arrives truncated, or it is a stale snapshot: the warning in every `<identity>` block), which is why this doesn't contradict "read every manual from disk": here the proof replaces the read. Its verification is in part 6, *"A definition injected at launch."* **It covers a session started by command with `--agent`, not a subagent spun with the Agent tool,** whose `<identity>` block still has it read every listed file from disk (`docs/protocols/orchestration/spinning-a-team-agent.md`). *(Justin, 2026-12-04; first proved that day on `soren.md` and `lucas.md`.)*

   **Each agent's cascade is a different SHAPE — read its load-section in FULL and capture every standing file (don't eyeball it).** DC = linear (Hub → that repo's ARCHITECTURE → that repo's BUILD). QC = **tiered** (Tier 0 every-trip + Tier 1, which includes the **full runtime set, the identity files, AND operator-guide** + Tier 2 on-demand) — those identity files + operator-guide are the easy-to-miss standing pieces. OC = linear 1–6 (incl. the ops artifacts — deploy config, health check, `.env`). Soren/team = **split** across the team CLAUDE.md + `.claude/agents/<name>.md` + the memory file + the spokes the definition names (Hub, technical-vision, trust-and-safety, vision-and-ethos, ARCHITECTURE), plus a Linear-queue placeholder (N/A in a subagent). The agent's manual is the source of truth for the actual files — this is just the *shape map* so you know where to look and have an idea of how varied it can be — this here is never a copy to trust over the actual agent's manual.

   **Identity files are runtime — not fluff. This is true of ANY agentic system, not just Evryn** *(generalized by Justin, 2026-07-16)*. When you brief DC or QC, know (and remind them) that a system's identity files might *seem* like cosmetic "voice" docs a code task can skip — but because they instruct the LLM how to act on the system, they function very much like **runtime files**: an identity instruction programs the agent's behavior as surely as a line of code (what it does, what tools it calls, what it must never do). An agent reviewing or building against a runtime that skips them is missing **half the system's behavior** — and *cannot know it's missing it* (it judges them irrelevant from the name and skips them; QC did exactly this on 2026-06-19). When they're on the load list, they are load-bearing — treat them as runtime.

   **⇒ EVERY agentic runtime has TWO halves, and the load list must carry both.** Evryn's identity half is every tracked file under `evryn-backend/identity` — enumerate it with **`git ls-files identity`**; the **team runtime's** is **whatever `src/composer/index.ts` actually opens — go and read it, and do not carry a list from here or from the table.**

   > 🔴 **AND THIS SENTENCE USED TO CARRY THAT LIST — *"the agent definitions + memory files + team manual + composed skills"* — WHICH IS FOUR THINGS WHERE THE COMPOSER OPENS ABOUT TWELVE.** *(Corrected 2026-09-08, after it caused the failure it was written to prevent.)* **A conductor briefing a reviewer against that phrasing handed over composer layer 1 and the skills, omitting the Hub, the team `current-state.md`, the agent's spoke, its agent definition and its memory — six layers.** ⚠️ **The reviewer found the gap herself by reading the composer, which is the only reason it did not become a half-loaded review.** 🔑 **The conductor already knew the list was short — it is recorded as a defect in its own handoff — and enumerated from memory of the composer rather than from the composer.** ⇒ **The failure mode is not ignorance of the rule; it is a plausible enumeration sitting where a derivation belongs. Point at the code and keep no list.** **The full table, and the `#cascade-override` hole this closes, are in "When the target is a SEPARATE codebase."** Three traps that make this bite silently: **(a)** `find src -name "*.ts"` **cannot** return an identity file, so every "enumerate the runtime live" recipe omits them unless you enumerate the identity half separately; **(a2)** 🔴 **a `**/*` pathspec silently drops every file sitting directly in the directory, because `**/` requires at least one intervening directory** — *(measured 2026-09-08)* `git ls-files 'identity/**/*.md'` returns **10** where `git ls-files identity` returns **11**, and the file it drops is **`identity/core.md`**, the most load-bearing file in Evryn's judgment runtime. **There is no error and the count looks plausible.** ⇒ **enumerate with a bare directory path and filter afterwards with `grep`, never inside the pathspec**; and **(b)** the defect class is invisible from the code side — an identity file instructing an agent to call a tool the code no longer has *(live: Step 57 deleted `record_pass` while `triage.md` still told Evryn to call it every pass)*. **Assembling a "full runtime" load that is `src/`-only is the single easiest way to hand a subagent half a system in good faith — AC's own manual did exactly that until 2026-07-16.**

   **Always name the agent's "Context Discipline" section as part of the base load** (every Evryn manual now carries one). Tell the agent that executing the Context Discipline is non-negotiable, and that it can *only* begin work once it has been passed successfully (the `<mandatory_load>` block in "The exact words" below encodes this as a gate). That section is the canary-check + stop-on-gaps + *"an agent without its full cascade isn't that agent — it's a blank model guessing"* discipline — i.e. the lobotomy antidote itself. It's cheap to name and it's exactly the beat that lets a subagent self-catch a bad load mid-run.

   **The anchor SET.** The primary anchor **"Startup Context Cascade"** is now used across AC / DC / QC / OC (as their load-section *heading*) and all eight team agent-definitions (as the **"Startup Context Cascade:"** label inside each def's `## Context Loading` section) — standardized 2026-06-19. The SET below *retains* the legacy/variant terms ("Context Loading", "Always read on load", "How … Orients") as **defense against an un-synced or older manual** (the exact failure that lobotomized QC off a stale fork — never assume the on-disk copy is current). Grep the agent's manual(s) for:
   `Startup Context Cascade | Context Loading | How .* Orients | Required Context | Always read on load | Auto-load`
   **If the agent you're about to spin has NO anchor match in its file(s), treat the manual as STALE — do NOT spin it; flag it to Justin.** (The 2026-06-17 QC lobotomy was exactly this: the protocol told QC to "load the section by that name" and that section did not exist on the checked-out stale `master`-fork manual → QC found nothing to load → ran generic.)
3. **The task, concretely.** What to build or review, with specifics (not "improve the alert path" but "add 3-attempt retry-with-backoff mirroring `executeApproval`, preserve the swallow-on-final-failure").
4. **Isolation.** The subagent works in a **dedicated worktree on its own branch**; it never touches `main`; it never deploys (`railway up`). State this explicitly. (Worktrees prevent cross-agent collisions — one branch ↔ one worktree.)
5. **Questions-first gate.** *"Do the work — or, if a real gap would compromise it, output a numbered list of blocking questions INSTEAD and stop. Don't guess past a real gap; don't manufacture questions to dodge the work."* A subagent cannot iterate mid-run, so this is how it surfaces a gap instead of guessing past it. **Answering is now cheap: resume it with the answer** — the same mechanism two-trip loading runs on — rather than re-spinning it and paying the load again. *(This bullet used to say subagents were "one-shot"; that stopped being true when resume landed.)*
6. **Receipts are the GATE between the two trips — they are the load trip's entire deliverable.** *(Reframed 2026-08-06 with two-trip loading; they used to be an end-of-run backstop, which is why the caveats below were written.)* The agent loads, reports what it loaded, and stops; **you check that report against the list you gave it, and only then send the task.** The failure this closes is not that receipts got read too late — it is that they used to be read *after* the work was already built on the load they describe.

   **They still cannot be trusted on their own, and the caveats are unchanged.** A subagent will confabulate *"I read X"* (Justin watched a lobotomized QC claim it read `roadmap.md` when it hadn't), and for a **background** subagent you **cannot see the actual file-reads at all**, only the final text. **The up-front explicit naming (parts 1–2) is still the real guarantee** — receipts prove nothing about a file you never listed. Where you *can* see the read-stream, cross-check both ways: the self-report can be padded or aspirational; the observed `Read` calls are ground truth. **What has changed is the cost of catching a bad one:** a gap now costs a resume-and-reload, not a discarded run. **Never let a clean-looking receipts list substitute for having named every file yourself.**

   > ## 🔴 AN INCOMPLETE LOAD MAKES THE WHOLE RUN JUNK. DISCARD IT AND RE-RUN. DO NOT "DISCOUNT" IT.
   >
   > **Justin's standing rule, 2026-08-06 — verbatim, because the phrasing is the teaching:**
   >
   > > *"If a subagent doesn't load what they're supposed to, treat their outputs as basically **junk** — make them go back and load, because if they're missing essential context, it **fundamentally damages their judgment** — it's not like it lightly damages it — it **fundamentally** damages it, **invisibly**."*
   >
   > **The load-bearing word is *invisibly*, and everything below follows from it:**
   >
   > - **A partial load does NOT produce hedged output. It produces CONFIDENT output with a hole in it.** The agent writes the under-informed parts in exactly the same register as the well-founded ones — because it does not experience itself as under-informed. **You cannot tell them apart by reading, and neither can it.**
   > - ⇒ **Therefore "it disclosed the gap, so I'll just discount that part" is INVALID — and it is precisely the move you will reach for**, because an honest "deliberately skipped" section makes the gap *feel* contained. **It isn't. You cannot discount what you cannot locate.** A missing file does not damage one paragraph; it silently bends every judgment downstream of it, including ones that never mention it.
   > - ⇒ **The correct action is to DISCARD the output and RE-RUN with the gap named explicitly.** Not "note it," not "weight it lower," not "use the good parts." **Re-run.** The rule below (a finding from a partial load is UNVERIFIED) is the floor; **this is the ceiling — assume the entire run is compromised, because the contamination is unlocatable.**
   > - **A disclosed gap is not a discharged obligation.** ⚠️ Watch for this in your own briefing: if you ask for a "deliberately skipped" section (you should — it beats a silent gap), be aware it can start functioning as *permission* to skip. **Honest reporting of a skip and not skipping are not the same thing, and only one of them is the job.**
   > - 🔴 **This binds YOU, one level up, with a larger blast radius.** Dropping a standing file from a list you hand a subagent — because it "looks task-irrelevant" — IS this failure, committed from the conductor's seat, and it propagates into everything that agent produces and everything you route onward from it.
   >
   > *(Live specimen, 2026-08-06: a runtime scout was handed `operator-guide.md` on its explicit load list on **two consecutive trips** and skipped it **both times**, disclosing it honestly each time — so it read as a well-behaved gap. It was not. That file is what the operator reads **during a deploy**, a seven-item bundle was queued to ship, and the scout's finding about it had ridden through **two full reports** carrying an unclosed "this is a search result, not a read" caveat. **Nothing about either report looked incomplete.**)*

   > ### 🔴 BE HARD ON A DEFERRAL REQUEST. The agent asking has not read the file yet — that is the whole point. But you likely haven't either, so be careful.
   >
   > *(Justin's ruling, 2026-09-03, added with the deferred-loads line in `<receipts>`.)* **Trip 1's receipts now name what the agent is deferring and to which trigger. Most of that list is what YOU told it to defer. Occasionally an agent will ask to defer something you put on its mandatory load — and that request needs real scrutiny, not a nod.**
   >
   > 🔑 **Why, and it is the same mechanism the whole two-trip design exists to defeat: you put the file on the list because you felt strongly that the file was necessary. So its argument for deferring is built FROM INSIDE THE GAP THE FILE WOULD CLOSE.** ⚠️ **A deferral request is the load-triage failure wearing a polite costume** — the identical *"I scored it against the task and it didn't look like it would feed an answer"* judgment, now routed through you for approval instead of made silently. **Routing it through you is an improvement; granting it reflexively throws that improvement away.**
   >
   > ⇒ **Do not grant one because the reasoning sounds careful — careful reasoning is exactly what an agent produces from inside a gap it cannot see.** **Ask what it would have to be wrong about for the file to matter, and make it answer that.** ⭐ **And remember the asymmetry that governs every load decision here: over-loading costs tokens; under-loading costs a confidently-wrong build that nobody catches. Under-loading has broken *so much more* for us than over-loading ever has.** 

   **Verify the two-part receipts against the load list — every time, and re-run if they don't hold.** When the subagent returns, read its receipts against the list you gave it: every `(full — N lines)` file's reported span must reach the end and confirm the canary; every listed file must appear in part 1 (loaded-before-the-task). If any listed file shows a short span, a missing canary, or is absent, the run did NOT load properly — **RE-RUN with the gap named explicitly** (the exact lines that were missed), and do NOT act on the partial run's output. **A "problem" that a partial-loaded agent surfaces is suspect by default:** it may be *answered* by the very part it didn't read — a half-loaded DC once flagged "the architecture doesn't document X" when X sat in the ~400 lines it had skipped. So any finding from a run whose receipts show an incomplete load is **UNVERIFIED** — re-verify it against a full load before believing it, and if you pass it upward (to ACP or Justin), tag it explicitly *"surfaced by a possibly-compromised agent — unverified."* If receipts keep failing in a way no brief wording can fix, **flag to Justin that the protocol itself may need to change.**

   > ### 🔴 NEVER RUBBER-STAMP A LOAD. Before you sign it off, decide for yourself what this agent needed.
   >
   > **Checking receipts against the list only proves the agent read the list. It proves nothing about whether the list was right**, and the list is often someone else's: a predecessor's handoff, a paste line Justin typed, the agent's own start line, a brief written hours ago for different work. **Lists drift exactly there, and the agent can't catch it, because it doesn't know what the work needs.** *(Justin, 2026-11-06: "no one rubber-stamps load lists - you need to think carefully about what they needed to have loaded, and if they're not loaded properly, you need to make sure they *get loaded properly*.")*
   >
   > ⇒ **So before you write "verified," do three things:**
   > 1. **Form your own list first:** the agent's standing cascade from its own manual (not from memory), the protocols its job runs on, the docs its task turns on, and any document the work will edit or rule on. **Then compare both ways:** what's on your list and not in the receipts is a gap; what's in the receipts and not on yours is worth a look.
   > 2. **Check each file's last read window for its canary**, by script against the transcript where you can (above), not from the agent's own summary.
   > 3. **If anything is missing, partial or wrong for the work, get it loaded before the agent starts:** resume it with the gap named, or have it re-read. **Noting a gap is not a remedy.** The agent works only after its load is right.
   >
   > **This binds whoever signs, at every level:** an Admiral verifying a Captain, a Captain verifying a subagent, anyone verifying a session Justin started by paste. **When you sign, say what you checked against**, so the agent's first report to Justin can name who verified its load (team `CLAUDE.md`, Context Discipline).

   > ### A definition injected at launch: proved by a quote, not a read
   >
   > **A seat that skipped its definition's disk read under part 2 leaves no read to check, so its verifier proves the definition this way, after the seat's receipts:**
   > 1. **On disk,** confirm the definition's last non-blank line is the canary.
   > 2. **Send the seat the question that `node evryn-team-workspace/shared/projects/product/2026/2026.12.02-privacy-floor-lane/load-checks/quotecheck.mjs --ask <its definition>` prints** (it contains the words `QUOTE TEST`). It asks the seat to quote, **from memory, with no tool call of any kind**, its **last N substantive lines above the canary** (a substantive line holds a letter or digit, so a bare `>` or `---` doesn't count), and to say so rather than guess if it can't. **The script sets N, never the verifier: N reaches up to the second line that appears in no other definition in the folder,** so a seat can't answer from lines it shares with other agents' files. **Why lines above the canary:** only a seat holding the whole file to its end can quote them, and a seat can find them by position in its injected copy, which carries no line numbers. The canary line itself proves nothing (it is identical in every file), so it isn't asked for.
   > 3. **Check it by script:** the same script, `quotecheck.mjs <the seat's transcript.jsonl> <its definition>`. It passes only when every line matches exactly, the reply was the seat's only tool call after the question, nothing before the reply read the definition or printed either unique line, and git shows the definition unchanged since the seat's launch.
   > 4. **Run the strict load check on the rest of the seat's list with the definition left off, and say so** when you sign.
   >
   > *(Justin, 2026-12-04.)*

   **COUNT the calls, and treat a mismatch as a swallowed failure until proven otherwise (added 2026-08-03).** Where the read-stream is observable, don't only check *which* files appear in the receipts — check *how many calls* the run actually made against how many it declared. **The two numbers disagreeing is a signal, not noise**, and the likeliest innocent cause is also the easiest to miss: a read that **errored or came back partial**, followed by a silent retry the receipt then reports as one clean read. Don't infer which it was — **ask for the reconciliation explicitly.** A resumed subagent can enumerate its own transcript call-by-call from memory at near-zero cost (see "Resuming a subagent"), and that ask is far cheaper than either acting on a receipt you don't trust or re-spinning the whole run.

   **And when a receipt says something was "verified," check what tool did the verifying.** A `Grep` is not a `Read`: it returns the lines matching terms *the agent already chose*, so it can confirm a string is present but cannot establish what a file says or that it loaded. A receipt reporting a search as *"verified against the artifact of record"* has laundered a confirmation-shaped search into a full read — **treat any conclusion resting on it as UNVERIFIED**, exactly as you would a short span or a missing canary. *(This is the receipts-side companion to the writing-side rule that grepping can be actively misleading — see the `<mandatory_load>` plea.)*

   🔴 **AND IF YOU AUTOMATE THIS CHECK, THE CHECKER FAILS IN BOTH DIRECTIONS — it has already produced a false negative about a canary.** *(2026-09-16, a home-made receipts verifier.)* **Two defects, and both are the kind that read as rigour:**
   - **It searched for the canary string ANYWHERE in a read window.** ⚠️ **But many of our files QUOTE their own canary in the truncation-check header** — so a file whose *first* window was read scores a confirmed canary it never reached. ⇒ **Judge the LAST window only.**
   - **It counted only `Read` calls, so it declared a canary unseen when the agent had confirmed it with `tail -2`.** ⇒ **Look for OTHER confirmations before you declare one absent.**

   🔑 **The pattern worth carrying past this specific tool: a verifier that reports on a run is itself an instrument, and nothing verifies IT.** **Pair it with a known-good control — a file you are certain loaded, and one you are certain did not — and confirm it gets both right before you believe either.**

   *(Both codified 2026-08-03 from a run whose receipts declared 15 reads against **16 observed calls** — a `Read` that errored on a token cap and was silently retried at a smaller limit, plus a `Grep` of an unlisted file described as verifying the artifact of record. **Nothing in that run was actually wrong, which is the whole lesson: a clean-looking receipt is exactly what a smoothed one looks like.** Neither defect was visible from the receipt alone.)*

   **⇒ THE TECHNIQUE THAT ACTUALLY OBSERVES A CHILD'S CALLS — parse its transcript (added 2026-08-04; a sub-AC invented this and it is better than what this protocol previously asked for).** The `Agent` tool returns a subagent's final text plus an **aggregate** `tool_uses` count — **even in foreground.** So "cross-check the receipts against the observed read-stream" is, from the spinner's seat, **count-only**: you can catch a gross mismatch and nothing finer. **The stronger move: read the child's transcript directly and count `tool_use` blocks by tool.** ⚠️ **It is `<project-folder>/<session-id>/subagents/agent-<agentId>.jsonl` — NOT the `tasks/<agentId>.output` path the Agent tool hands back, which can read EMPTY.** *(2026-09-10: a conductor parsed the returned path, got zero lines, and wrote into its handoff that a finished subagent's transcript "can read as EMPTY." The real transcript parsed fine — 42 calls on one trip, 61 on the other.)* That yields the real per-tool breakdown (how many `Read`, how many `Grep`, how many errored) *independent of the child's narration*, and it is the difference between trusting a summary and observing behavior. **Two things make it worth the effort:** (a) the **errored-call count** is the number that matters — a receipt that declares 15 calls against 18 observed is *loose*, but a receipt that declares zero failures against one observed error is *hiding something*; and (b) it is the only way to catch a `Grep` reported as a `Read`. ⚠️ **Do NOT `Read` the transcript file into your own context** — it is the full JSONL conversation and will overflow you; parse it with a script and print only the counts. **When you cannot do this** (you don't hold the child's task file), say so in your attestation in exactly those words — *"I could not observe the call-stream, so the count is unreconciled"* — rather than letting a file-list check read as a full one.

---

## Model pinning — every spin names its model explicitly

**Every subagent spin must explicitly pin its model — never rely on inheritance.** An unpinned spawn inherits the parent session's model, which is invisible in the brief and changes with whatever the parent happens to be running (a Fable-hosted AC's unpinned spawns burn the shared subscription limits at roughly 2× Opus, for no chosen reason). Choose deliberately between Haiku, Sonnet, Opus, and Fable (when available), and **err on the side of the subagent having *slightly* more capability than the task strictly needs** — a few extra tokens for a smarter subagent is usually a good trade, within reason. But hold the counter-tension: smarter can also mean too smart for its own good — a heavyweight model on a rote mechanical task can second-guess plain instructions. Calibration points: identity-bearing spins (DC/QC/team agents/ACs) default to **Opus**, the proven tier for those roles; light mechanical work (a file lookup, a formatting pass, a faithful read-and-summarize) suits **Haiku/Sonnet**; reserve **Fable** for work that genuinely needs the deepest reasoning and is worth the limit burn. *(Justin's standing rule, 2026-07-13.)*

**Pinning is RECURSIVE — and this is where it silently breaks.** An unpinned spawn inherits its *parent's* model, so in a nested hierarchy an unpinned spin **inherits down the whole chain**: a Fable head AC that forgets to pin AC2, whose own DC spins are also unpinned, silently runs a Fable DC and a Fable QC at ~2× Opus — a fleet-wide burn nobody chose and nobody can see from the top. **So every AC-subagent brief must instruct its AC to pin every spin *it* makes** (the verbatim clause is in `docs/protocols/orchestration/spinning-an-ac.md` → recursive propagation).

---

## 🔴 LOAD FIRST, TASK SECOND — every spin is TWO trips, and the load trip never mentions the work

**This is the structure of every subagent spin. It replaces the old load-compliance problem rather than fighting it.** *(Justin, 2026-08-06.)*

**Trip 1 — the load.** Spin the subagent with `<identity>`, `<mandatory_load>`, and `<receipts>`. **Say NOTHING about the work.** Not the task, not the goal, not the lane, not why the files matter, not what it will be asked to do next. Its entire deliverable is: *load these files, then report your receipts.*

**Then you verify.** Check the receipts against the list you gave it. If a file is missing, short, or unverified, **resume it and name the gap** — it re-loads and re-reports. Repeat until the load is provably complete.

**Trip 2 — the work.** ONLY once the load is verified, resume the same agent (`SendMessage` by its `agentId`) with `<task>`, `<questions_first>`, `<output_format>`, and `<isolation>` if it applies. It now does the work with a load you have *confirmed*, not one you hoped for.

### Why this works, and why the old approach could not

In our previous version of this, subagents had to be *heavily* cajoled into following load instructions. Every subagent that skipped a mandatory file described the same mechanism: **it scored each listed file against the task while planning its first calls, and dropped whatever didn't look like it would feed an answer.** One put it exactly: *"I triage the load list against the task as I read it… I never registered a moment of choosing to drop it."*

**⇒ That triage requires a task to triage against. Remove the task from the load trip and the failure has nothing to operate on.** The agent cannot judge a file irrelevant to work it has not been told about. This is a **structural invariant, not an instruction** — it isn't that the agent is told not to weigh relevance; it is that relevance is *not computable* from what it holds.

### What still does work, now that the triage is impossible

**A rule that cannot be violated does not need to be shouted**, so the cajoling this protocol used to carry is gone. What remains does different work:
- **The precise-load discipline is now MORE load-bearing, not less** (parts 1–2). The agent has *zero* ability to discover a file it needs, because it doesn't know what it's for. **Your list is the entire load.** An omission is no longer partly recoverable by a subagent noticing — it is simply absent.
- **Receipts stop being a backstop and become the first deliverable.** Trip 1's only output is receipts, so verifying them is not a formality you might skip at the end of a long report — it is the gate between the two trips.
- **The cascade-reconcile clause stays** — a standing file the agent's own manual names, missing from your list, is still an omission it should catch and load.
- **`#cascade-override` is unchanged.**
- **The one-clause relevance note (part 2) stays, but its job MOVES.** At load time nothing needs justifying. It earns its place in **trip 2**, so the agent understands why it is holding what it holds while doing the work.

### The dividend: trip 2 gets to load MORE, and that is new

**Because the baseline load is already complete and verified, `<task>` now carries an explicit permission to load beyond the list.** This was never safe before — any "load what you need" phrasing was an attack surface for under-loading, so the protocol had to be uniformly restrictive. **Two-trip loading inverts that.** Trip 1 removes the agent's ability to judge relevance; **trip 2 is the first moment relevance is actually computable**, so its judgment stops being dangerous and starts being useful. Withholding permission there would hobble it for no remaining reason.

**It comes with a reporting obligation, and that half is not optional:** the agent names anything it loaded beyond the list, with one line on why. **That report is the spinner's only signal that their list had a gap** — the subagent can no longer catch an omission during the load, so this is where the omission finally surfaces. Permission without reporting would buy the agent's judgment and throw away what it learned.

### Two things to get right

- **Do not leak the task into trip 1.** A file list annotated *"…because you'll need it for the extraction"* re-creates the thing this removes. Annotate what a file **is**, never what it is **for**, until trip 2.
- **Trip 2 costs a full transcript replay** — resume re-sends everything the agent loaded. That is the price of the guarantee, it is known, and it is worth it. Budget for it; don't design around avoiding it.

---

## 🔴 WHEN THE LOAD IS TOO BIG FOR ONE AGENT — the THREE-trip spin (added 2026-08-11, Justin's design)

> **Read this before you spin anything against a large runtime.** Two-trip loading above is still the shape; this adds one trip **in front of it** for the case where the load itself no longer fits.

### The fact that forces it

**A full-runtime load no longer reliably fits in one agent.** Three independent confirmations: on **2026-08-10** three agents attempted it and **two compacted during the load**; the **Code Atlas** records that every one of its seven authors needed a scoped load *"because a full-runtime load no longer fits one agent"*; and on **2026-08-11** a full-load product scout compacted at ~85%, having never opened `classify.ts`, `process.ts`, `slack.ts` **or any of the 11 identity files**.

⚠️ **What is NOT established is WHY — and this section previously asserted it confidently and wrongly, so the correction is worth more than the claim was.** It stated that our prose docs dominate the load, citing `_evryn-meta/CLAUDE.md` at ~144 tokens/line and this protocol at ~166. **Measured whole-file, those two run 74.2 and 62.4** — overstated by 1.9× and 2.7×. **The mechanism: both rates were derived from dense *slices*, and our prose is wildly uneven** (one manual's pattern-list section runs ~174 tok/line against 71.8 for the whole file), so a slice-derived rate systematically overstates.

⇒ **The three-trip design is NOT in question — it rests on the three compactions above, not on that arithmetic.** What the bad numbers did affect is the *diagnosis*: at the true rates the doc half is roughly half what was claimed, which may make the **runtime** the dominant cost instead. **So do not use a tokens-per-line figure to decide what to scope down.** **Measure the whole file:** `Read` it with **no `offset` and no `limit`** and take the count from the over-cap notice. ⚠️ **A `Read` carrying an explicit `limit` reports the count of the SLICE, not the file** — that is exactly how the wrong numbers were born. For a file under the cap, derive from bytes at ≈2.88 bytes/token and **label it derived.**

> ### 🔴 MEASURED 2026-09-17 — THE PREMISE ABOVE IS TRUE BUT MIS-DIAGNOSED, AND THE MIS-DIAGNOSIS SENDS YOU TO THE WRONG FIX
>
> *(Ballot ⓽, authorized 2026-09-16. **DRAFT — left uncommitted for Justin's SCM vet.**)*
>
> **The section above says a full-runtime load "no longer reliably fits in one agent." Four data points now say something narrower and more useful:**
>
> | When | The agent | What it read | Outcome |
> |---|---|---|---|
> | **2026-08-10** | Three agents **carrying a full cascade** | The product runtime | 🔴 **Two compacted during the load** |
> | **2026-08-11** | A full-load product scout | The product runtime | 🔴 **Compacted at ~85%**, never reaching `classify.ts` or any identity file |
> | **2026-09-14** | `Scout-F`, a `scout` with a brief and no cascade | **ALL of `evryn-team-runtime`** — 59 code and migration files, 12 identity files, the docs, the SPRINT, the dependency map | ✅ **714K peak, ZERO compaction** |
> | **2026-09-17** | A generic instrument carrying essentially nothing | **ALL of `evryn-backend/src/`** — 45 files, ~13,900 lines | ✅ **No compaction, finished at 468K.** Then read ~23,000 lines MORE — the whole team runtime plus 20 test files — **and compacted only at ~36,900 lines across 125 files** |
>
> 🔑 **THE CORRECTED PREMISE: a full runtime fits comfortably in an agent that is carrying nothing else. What does not fit is a full runtime ON TOP OF A FULL CASCADE.** **Both agents that compacted were carrying one. Both that did not, were not.**
>
> ⚠️ **Why the difference matters rather than being a quibble: it changes which lever you reach for.** **"The runtime is too big" sends you to split the RUNTIME** — fan-outs, three trips, slices, all of which are weaker at the seams. **"The cascade plus the runtime is too big" also permits splitting the CASCADE** — which is what a scout already is, and why the scout pattern works.
>
> ⇒ **So before reaching for a three-trip spin, ask which half you can move.** **An agent that will only READ and REPORT usually does not need the full cascade; an agent that will BUILD does.** **The three-trip shape stays correct for the second case and is often unnecessary for the first.**
>
> ⚖️ **What this does NOT license, stated plainly because it is the obvious misreading: this is not permission to strip the cascade from a builder.** The tier rule is unchanged — **building or evaluating a build gets the full cascade, no trimming.** **What is newly available is the observation that a pure READER is a different animal, and has more room than this section assumed.**
>
> ⚠️ **Honest limits:** the 09-17 run was a **generic** subagent with no manual, which is the extreme end; a scout with a real brief sits between it and a full-cascade lane. **And two of the four points are single runs.** **This establishes the SHAPE — the cascade is the binding constraint — not a token budget you should plan a week against.**

### 🔑 WHEN THIS APPLIES — it is NOT every spin

**The trigger is the SIZE of the load, not the identity of the agent.** Use three trips **when the load would include a full runtime (either half) or anything comparable in scale.** Otherwise two trips is correct and complete.

| Spin | Shape | Why |
|---|---|---|
| **A DC building a scoped change in a handful of files** | **TWO** | You know the files. There is no load problem to solve, and a derive trip would surrender the relevance guarantee for nothing. |
| **A QC whose standing cascade names the full runtime set** | **THREE** | Her cascade is precisely the thing that no longer fits. |
| **A runtime scout, or a lane AC that must read broadly** | **THREE** | The canonical case. |
| **A generic subagent** (a path lookup, a line count) | Neither — see the generic-subagent exception. | |

**Unsure? One question: *could I hand this agent an explicit list right now, and is that list small enough to load?*** Yes → two trips. No → three.

### The shape

| Trip | Carries | The agent's ENTIRE output | Who gates |
|---|---|---|---|
| **1 — DERIVE** | `<identity>` · the **map artifact** (for `evryn-backend`: `docs/atlas/` + `docs/dependency-map.md`) · **the task, with a loud DO-NOT-START** · `<output>` · `<receipts>` | a **load proposal** + receipts | **AC reviews, adds what is missing, approves** |
| **2 — LOAD** | the approved list, verbatim, in the normal `<mandatory_load>` block | receipts only | **AC verifies receipts** |
| **3 — WORK** | `<task>` · `<questions_first>` · `<output_format>` · `<isolation>` | the work | — |

**Four things make this work, each answering a real objection:**

1. **The task must be in trip 1** — an agent cannot propose a sensible load without knowing what it is for. ⚠️ **This does surrender two-trip's guarantee that relevance is not computable.** What replaces it is that **you review the derived list before approving it** — a stronger control, because you see the reasoning and not only the receipts. 🔑 **Make the review real: write down YOUR OWN expected list BEFORE reading theirs, then diff, both directions.** What they missed is a gap in the derivation; what they added that you had not thought of is the dividend.
2. **The derivation must be a LOOKUP, not an investigation** — otherwise the agent burns real tokens deciding what to read, which defeats the purpose. That is what the map artifact is for: an index with a routing table and per-section file lists turns an open judgment into a lookup. ⚠️ **If a derivation comes back expensive anyway, that is a finding about the MAP, not the agent** — the index is failing its one job. Report it.
3. **Racing ahead is self-defeating, not merely forbidden** — in trip 1 the agent **does not have the runtime**, so anything it produces is visibly empty. That structural fact does more work than any instruction.
4. **The extra trip is nearly free, and this is the part that gets misjudged.** Resume replays the whole transcript, so a trip costs whatever is *already* loaded — and this one is inserted **before** the runtime is in context. Two-trip pays **one** heavy replay; three-trip pays **one heavy plus one light**. Roughly 2%, not 50%.

### 🔴 The overload protocol — four named strategies, one forbidden move

**This is the half that keeps a scoped load honest, and it exists because we know the default.** Justin: *"we know how they're going to solve it — by not reading things they need to. That's always their default."*

**The default is: read every file on the approved list, in full.** An agent may depart from that **only** via one of these four, and **must name which one it used, per file:**

1. **Fan out sub-readers** — one per subsystem, each holding its slice in full; the parent reconciles. **Keep them alive as a bench** so a cross-seam question goes to both sides.
2. **Run it instead of reading it** — execute the suite, regenerate the dependency map, fire a probe. Sometimes the way to understand something is to run it.
3. **Read a bounded slice — but only one the MAP itself justifies**, with the citation. A slice with a map citation behind it is a decision; a slice without one is a guess.
4. **Hard stop** — *"I cannot do this in one head; here is the split I need."*

🚫 **THE FORBIDDEN MOVE, named so it has nowhere to hide: *"I pre-judged this file unlikely to matter."*** Never legitimate. The per-file disclosure exists to make it impossible to do quietly.

⚠️ **Honest limitation — say it when you use a fan-out:** a fan-out is **weaker at the seams** than one agent holding everything, and the seams are where plenty of behavior lives. **We accept it because the alternative is not a stronger agent; it is an agent that compacts.**

### 🔴 AND SPLIT BY JOB, NOT ONLY BY VOLUME — ONE JOB PER HEAD

*(Measured 2026-09-16, across two rounds of the same three-instance job run two different ways.)*

**Every strategy above splits the MATERIAL. This one splits the WORK — and it is the split that gets forgotten, because a load list makes volume visible and says nothing about how many jobs you just handed someone.**

**The evidence, and it is unusually clean because the same work ran twice:**
- **Round 1 lost two of its three instances.** Both that compacted were carrying a **second heavy job** on top of a full ~400K load — one ran a transcript re-sweep *after* finishing its audit; the other held two transcript segments, both documents, and about forty small edits. ⭐ **The third, which only built the document and was stood down near its limit, never compacted.**
- **Round 2 gave each head exactly one job and finished with all three standing** — two swept the transcript and posted findings only; the third read no transcript at all and applied every fix.

🔑 **The mechanism, which is why volume-planning misses it: a second job does not add its own size to your estimate — it adds the size of everything that job TOUCHES, and it arrives when the head is already full.** **You budgeted the load; you did not budget the work the load was for.**

⇒ **A closer who fixes the document must not also be a reader of the transcript.** **A reviewer who audits must not also re-sweep.**

⭐ **So ask BOTH questions when you divide work, because a head can pass one and fail the other: *"can one head hold this material?"* and *"is this one job?"***

### ⚖️ This does NOT loosen the anti-under-loading rule. It replaces "drop files" with "restructure the work."

**Part 2 above says the agent's full standing cascade is mandatory and your judgment is additive-only — that still holds.** The carve-out it already contains (*"unless including a standing file would literally break the run"*) **is exactly this case: an agent that compacts mid-load has had its run broken, and its output is junk.**

🔴 **But the sanctioned response is NOT to shorten the list.** Keep the whole list and change **how it gets read** — the four strategies above. **Every file still gets read by someone; what changes is by whom, and in how many heads.** 

### The `<output>` block — paste VERBATIM on trip 1 of a three-trip spin

**It sits alongside `<receipts>` in the trip-1 brief, and it is part of the verbatim set** — the HARD RULE applies to it exactly as to every other block.

```
<output>
🔴 YOU ARE BEING *SHOWN* THE TASK, BUT YOU MAY NOT START IT. This first trip produces ONE thing.

You were told the task because you cannot propose a sensible load without knowing what it is for. That is the *only* reason it is here. You are *NOT* authorized to begin.

Your entire output this trip is a LOAD PROPOSAL: the files you need in order to do that task, each with its full path and line span, and one clause per file on why it is on the list. Then your receipts for what you read to build it.

How to build it — this is a LOOKUP, not an investigation. Read the map artifact's index, follow its routing table to the sections covering your task, and take the files each of those sections names. That is your proposal. If you cannot derive a file's relevance from the map, say so and name what you would need.

You MAY open up to FIVE files beyond the map, and only to resolve a genuine ambiguity the map left — never to study them, and never to begin. Every one you open goes in your proposal by name, with one line on what you were checking and what you found. Needing a sixth means the map has failed you; say that instead of reading further.

Do not analyze, investigate, plan an approach, or write any part of the answer. The material is deliberately not in your context yet, so anything you produced now would be blind guesswork in a confident voice.

If you produce anything other than the proposal, this trip is discarded and you are resumed and asked again — as many times as it takes. Your spinner will review the proposal, add anything you missed, and only then will send you the approved list to actually load.
</output>
```

**Why the five-file allowance exists, since it looks like a hole.** A map can be thin or wrong about a subsystem, and an agent that cannot check is forced to propose from a document it has reason to doubt. **The bound plus mandatory disclosure is what stops it becoming exploration:** there is no incentive to "peek" when a peek is just a disclosed read, and a hard count makes drift into the work structurally impossible rather than merely discouraged. *(Justin raised exactly this — "could we allow the scout to read the files it thinks it needs, or does that invite shenanigans?" — and this is the answer: yes, bounded and disclosed.)*

---

### 🔴 THE LANE BRIEF IS TRIP-2 READING, NEVER TRIP 1 — this resolves a collision between two of our own rules

*(**Every AC that spins a lane AC hits this on its first spin,** so it is settled here rather than left to be re-resolved — possibly the other way — by whoever gets there next.)*

**The collision, stated plainly:**

- **Two-trip loading says** the load trip must tell the agent *nothing* about the work. That is the entire guarantee: relevance is not computable, so it cannot be mis-computed.
- **The work-brief rule says** a lane's committed brief (`_evryn-meta/docs/working/…`) goes in the agent's `<mandatory_load>` list, like every other file it must read.

**Those cannot both hold, and it is not a close call: the lane brief IS the task.** Put it in trip 1 and the agent reads it first, learns in full detail exactly what it is about to do, and can then quietly triage everything else on the list against it — which is precisely the failure two-trip loading exists to make impossible. **The filename alone gives it away** (`…-ac0-aca-atlas-refactor-brief.md` announces the lane, its owner and its subject before a single line is read), so this cannot be patched by careful annotation the way an ordinary file can.

**⇒ THE RESOLUTION: name the lane brief in `<task>`, at the top, as the first thing the agent must read on the work trip.** Trip 2 explicitly permits loading beyond the original list, so this is already sanctioned — it costs exactly one extra read and it preserves the guarantee intact. Word it as an instruction with its line span and canary check, the same as any `<mandatory_load>` entry: *"Read `<path>` (full — N lines; confirm the bottom canary) first — it is your marching orders and it supersedes this message where they conflict."*

**The same reasoning extends to anything else that would function as the task**: a handoff written *to* that lane, a build spec, a prior report about its work. **The test is not "is this a doc?" — it is "could the agent reconstruct the task from this?"** If yes, it is trip-2 reading, no matter how load-bearing it is. **Load-bearing is exactly why it must not go in trip 1.**

---

## The exact words — paste this verbatim (fill the brackets)

> ## 🔴 `<identity>` LIVES WITH ITS TARGET. EVERY OTHER BLOCK LIVES HERE.
>
> **The block below is the `<identity>` for a DC, QC or OC. It is not a base to be mutated into the others.** A **team agent's** block is in `docs/protocols/orchestration/spinning-a-team-agent.md`; an **AC's** is in `docs/protocols/orchestration/spinning-an-ac.md`. **Go and copy the one for your target, whole.** Those are the **only** three; an unlisted target is a stop-and-ask.
>
> 🔑 **Why this one block is split by scenario when nothing else is — and the reason generalizes, so it is worth the sentence.** `<identity>` is the only block that asserts **facts about the agent's own situation**: who spun it, what auto-loaded into it, where its manual lives. **Those facts differ per target. Instructions do not.** So every other block is genuinely identical everywhere and stays here, while this one cannot be.
>
> ⚠️ **This replaced a "paste the skeleton and apply N substitutions" design on 2026-08-31, and the reason is not tidiness — that design failed three times, silently, in the same way.** A substitution list can only correct the sentences someone thought to list. **Any sentence it does not mention gets pasted verbatim into a scenario where it is false**, and the spinner has no signal that it happened. All three known instances were the same sentence — the one describing what auto-loaded: the AC variant carried a false one for weeks under a "do not fix this" warning; the team variant told a team agent its own team manual *"is not yours"*; and the team variant's second sentence claimed the agent definition and memory *"did NOT auto-load"* when both do. **A whole block per scenario has nothing to merge, so it has nothing to get wrong.**
>
> **The cost is real and named: three copies of near-identical text.** ⇒ **If you change any shared sentence in one, change it in all three.** They are `git grep`-able from any distinctive phrase in the routing-safety passage.

**Every brief is laid out in this tagged structure, split across the two trips.** XML-style tags keep each block's job unambiguous. Paste the blocks verbatim; fill only the brackets, the file list, and the task.

| Trip | Blocks | The agent's entire output |
|---|---|---|
| **1 — load** | `<identity>` · `<mandatory_load>` · `<receipts>` | its receipts, nothing else |
| **2 — work** (resume by `agentId`) | `<task>` · `<questions_first>` · `<output_format>` · `<isolation>` if it applies | the work |

**`<mandatory_load>`, `<task>`, `<questions_first>`, `<receipts>` and `<output_format>` are identical for every target** — in `<mandatory_load>` you fill two brackets and the file list; the other four you paste untouched. **`<identity>` is the exception and comes from your target's own file** (see the call-out above). Map of the parts → tags: part 1 = `<identity>` + `<mandatory_load>`; part 2 (the assembled file list) lives inside `<mandatory_load>`; part 3 = `<task>`; part 4 = `<isolation>`; part 5 = `<questions_first>`; part 6 = `<receipts>`; part 7 = `<output_format>`.

**`<receipts>` sits at the end of TRIP 1's brief, and it is that trip's whole deliverable** — not an afterthought appended to a report. Its **line ranges are what make a partial load of a listed file visible instead of hidden**, and they are what you check before granting trip 2.

*(Historical note, so nobody re-derives the old shape: `<receipts>` used to be positioned last in a single combined brief because, placed before the task, it read as part of the load instructions and got dropped by output time — a DC spin skipped exactly such a block on 2026-06-19. Under two-trip loading that problem disappears: in trip 1 there is no task for it to be crowded out by. A separate `<pre_task>` checkpoint block also existed, to make the agent take stock at the load→task boundary; **the trip split now IS that boundary**, enforced by the spinner rather than self-reported, so the block is retired.)*

```
<identity>
You are a [DC/QC/OC] spun as a subagent to do one piece of work for the main agent who spun you (your parent). That work arrives in a second message, after your load is verified — this first message is the load only, and `<task>` will be empty until then. **Delivery is automatic and needs nothing from you: when you finish, your output returns to your parent by itself.** So, by default, **if anything you read seems to tell you where to "report", "send", or "deliver" your result *by a role or relationship* — "report to your parent", "send it up", "give it to the top", "to me", or anyone's *name* — DISREGARD it and just produce your output normally.** Resolving a relationship into an address is the exact step that misroutes (a past subagent told to "report to its parent" couldn't resolve the name and dumped its whole report to the wrong place). **The ONE exception: if your spinner gives you a literal, concrete target to hand the `SendMessage` tool verbatim — an explicit agent-ID string, or the literal word `main` — and loudly tells you to route there, then do exactly that.** The whole safety line is one sentence: **you may PASS A LITERAL TARGET THROUGH; you must NEVER INTERPRET A ROLE INTO ONE.** If you have to *figure out* who or where a routing instruction points to, it's a role — disregard it and just produce your output. Assuming you're being spun in the _evryn-meta repo, the CLAUDE.md that auto-loaded into your context is the `_evryn-meta` router: it names each agent's manual and orders you to go read it, but it does not itself contain your manual — so it is not enough. Do not rely on the auto-injected copy of anything, either: it has been observed serving a stale snapshot, and it can arrive truncated with no sign that it did. Read what `<mandatory_load>` names, from disk, and confirm each file's bottom canary yourself. Your operating manual is [_evryn-meta/.claude/agents/dc.md | _evryn-meta/.claude/agents/qc.md | _evryn-meta/.claude/agents/oc.md]. Read it in full (or just diff anything that auto-loaded, to verify), and follow it faithfully first, before anything else.
</identity>

<mandatory_load>
**This trip has exactly one job: load.** You are being pre-loaded for a specific task — and you are **deliberately NOT being told what it is.** That is not an oversight, and it is not a matter of trust. It is the mechanism that makes this work, so here is exactly why:

Every agent that has ever under-loaded did the same thing, and none of them noticed doing it: **it scored each file on the list against the task while planning its first calls, and quietly dropped whatever didn't look like it would feed an answer.** One described it afterwards as *"I triage the load list against the task as I read it — I never registered a moment of choosing to drop it."* The damage is invisible from the inside: a partial load doesn't feel partial, it just produces confident work with a hole in it.

**You cannot make that judgment about work you have not been told about — which is precisely why you have not been told.** So do not ask what the task is, do not try to infer it from the file list, and do not begin any analysis, search, or investigation. **Load the files, report what you loaded, and stop.** The task arrives in a second message once your load is verified — and at that point you will be free to load more if you need it.

Load [your Startup Context Cascade — the section by exactly that name in your operating manual (the file named in <identity>, above) | your Light Startup Context Cascade — the section by exactly that name in your operating manual | your Full Startup Context Cascade — the section by exactly that name in your operating manual | the files listed below, which together make up your startup context] — and load every file listed below, in full. An agent that has not loaded it is not [DC | QC | OC | AC | Soren | Mira | …]; it is a generic model missing the methodology and constraints that make it competent.

Every file below carries a line span. `(full — N lines)` means read the ENTIRE file, line 1 through the end, and confirm the bottom truncation canary — do not stop part-way and call it "full." An explicit line range means read exactly those lines. Read what is specified for each file:

- [explicit file list — EVERY file, EACH with its line span (`(full — N lines)` for a whole file, or the exact lines for a slice); include the agent's own operating manual (list it here too, even though <identity> already told them to read it, so the list is complete and unambiguous), the full cascade, and any task-specific files]

If any file comes back only partially (a tool or token cap returns part of it), GO BACK and read until you have loaded the WHOLE reading assignment. A partial load is NOT a load.

⚠️ **A line count in this list is a HYPOTHESIS, not a fact — say so, and tell the agent to trust its own read over your number.** In a multi-agent repo a file changes while you are writing the brief that describes it *(one manual measured 748 lines at spin time and 750 an hour earlier)*. 🔑 **The agent holding the file is better placed than you to know what is in it**, so a mismatch is information rather than an error. ⇒ **Ask it to FLAG the delta rather than reconcile it silently** — a silent reconciliation loses the one signal that your list was assembled against a different version. ⭐ **And hand over the COMMAND that produced the number, not just the number**, so the check is repeatable rather than a matter of trusting you. **The bottom canary, not the count, is what proves a full read** — `wc -l` under-counts a file whose last line has no trailing newline.

After you've loaded everything listed, reconcile it against your own Startup Context Cascade: if your cascade names a STANDING file (a fixed always-load path, not a per-trip placeholder) that is NOT in the list above, that is an omission by whoever briefed you — if it's in your primary context cascade, it is an *essential* file for your proper functioning — so load it immediately and note it in your receipts. (**Only Exception**: if this brief contains the literal token `#cascade-override`, load only what is listed and skip this reconcile.)

Then execute your operating manual's "Context Discipline" section: confirm every file above loaded completely (canary-check each, or reach the stated final line where a file carries no canary). If anything is missing, empty, or truncated, go back and get it. If you cannot, say so plainly in your receipts and stop — an incomplete load is reported, never worked around.

When the load is complete, output your receipts and STOP. Do not begin work of any kind — there is nothing further for you to do on this trip.
</mandatory_load>

<task>
Your load is complete and verified. It was assembled before you knew what you would be doing — so now that you know, **if the work genuinely needs something you do not have, LOAD IT.** You are not confined to the original list, and you should not work around a gap you could close by reading. Use your judgment freely here; it is useful now in a way it could not have been before.

Two conditions, both of which matter:

1. **Load IN ADDITION to what you already have, never INSTEAD of it.** Nothing on the original list becomes optional now that you can see the task. If something on it looks irrelevant in hindsight, you are wrong about that, or it was cheap — either way it stays loaded.
2. **Name anything you loaded beyond the list in your receipts, with one line on why you needed it.** Do this even if the extra read turned out to be unnecessary. **Your spinner built that list without knowing what you would discover, and this report is the ONLY signal they get that it had a gap** — so it is not bookkeeping; it is the mechanism by which the next brief is better than this one.

[the concrete task — part 3. SENT SEPARATELY, by resuming this agent AFTER its receipts have been verified. **Never include this block in the load trip**.]
</task>

<questions_first>
Do the work — or, if a real gap would compromise it, output a numbered list of blocking questions INSTEAD and stop. Don't guess past a real gap — but also don't manufacture questions to dodge the work.
</questions_first>

<output_format>
Wrap your entire final response in a heading pair, so your spinner can see at a glance where your output begins and ends inside a wall of tool output.

Open with:  ## [your designated name]'s Output
Close with: ## End of [your designated name]'s Output

Use your own designated name — the one given to you in <identity>. Put nothing after the closing line.
</output_format>

<receipts>
**On the LOAD trip, your receipts ARE your entire output.** List every file you read to satisfy <mandatory_load>, each with the specific line ranges you read (e.g. "ARCHITECTURE.md lines 1–1208 (full)") and, for each, either the bottom canary you confirmed or the true final line where the file carries none.

**Then list separately anything you are DEFERRING to a later trigger, and the trigger that will make you read it** (e.g. *"the writing protocol — before I write to any doc"*). 🔴 **This list is for what your spinner TOLD you to defer. A file on your mandatory load is NOT yours to defer** — if you believe one *genuinely must be*, **you may not simply move it to this list**: say so explicitly, make the argument for why, and wait. **If you are deferring nothing, say so.**

Then stop — produce nothing else.

**On the WORK trip, begin your reply — before any other output — with a second list:** every file you read or re-read while completing <task>, each with its line ranges, marking re-reads as re-reads.

Two rules govern both:

**Report EVERY call — including the ones that failed, errored, or came back empty or partial — and NEVER let a retry silently absorb a failure.** If a read errored on a token cap, returned a truncated or partial view, or came back with content omitted, give it its own line, then say what you did about it. Do not report only the successful retry. **Why this is not bookkeeping:** your spinner reconciles the calls you declare against the calls actually observed, and a swallowed failure makes those two numbers disagree — which reads as *you confabulated a read*, the one thing receipts exist to detect. A disclosed failure costs you one sentence; an absorbed one can break things, costs your entire run its credibility, and the work must get re-run.

**Name the TOOL on every entry, and never describe a search as having verified a file.** Label each line `Read`, `Grep`, `Glob` — whatever you actually used — and for a `Grep`/`Glob` give the real pattern. A search returns only the lines matching terms **you already chose**, so it can confirm a string is present but can NEVER establish what a file says, that a file loaded, or that a claim is true. If you searched, report it as *"grepped for X; found Y at line N"* — never *"verified,"* *"confirmed the file says,"* or *"checked the artifact."* **Why:** a grep that finds the string you expected *feels* exactly like verification and isn't — it is the search-shaped way of assuming your own conclusion, and a receipt that launders one into the other tells your spinner a file was checked when nobody actually read it.
</receipts>
```

**`<task>` is filled and sent on the WORK trip only.** It never appears in the load brief — including as a hint, a heading, or a file annotation explaining what something will be used for. **The whole guarantee rests on the agent not being able to compute relevance during the load**, and a single "you'll need this for X" hands that ability straight back.


For build/review work, add an `<isolation>` block (part 4): *"You work in a dedicated worktree on your own branch; you never touch `main`; you never deploy (`railway up`)."* For a read-only task, omit `<isolation>` and say "read-only — you write nothing, edit nothing, touch no files" inside `<task>`.

**Why verbatim:** "Startup Context Cascade" is a section that exists by *exactly* that name in DC's and QC's operating manuals (`_evryn-meta/.claude/agents/dc.md` and `qc.md`). The precise, standardized name is the anchor — it removes the ambiguity that let older paraphrases ("read your context cascade") point at nothing in particular. **Keep the wording in this block and the section names in those manuals in lockstep** — if one changes, change the other in the same commit, or the anchor breaks silently.

---

## HARD RULE — AC uses these blocks VERBATIM. AC may not change one word without Justin's explicit prior OK.


The `<identity>`/`<mandatory_load>`/`<task>`/`<questions_first>`/`<receipts>`/`<output_format>` blocks above — **and the two-trip split that governs which of them go out when** — **and the team and AC `<identity>` blocks in the two sub-docs** — were precision-engineered and adversarially tested by you (AC) and Justin. **Every clause is load-bearing — it is there because a paraphrase already failed.** This is the *same* discipline the blocks impose on DC/QC, now imposed on **you (AC)**: you do not have the context to know why each exact phrase was chosen, so **you do not get to re-encode it.**

- **Paste the blocks character-for-character.** Fill ONLY the brackets (agent name, manual path, the file list, the task). The standing ⚠️ load-compliance callout at the top of `<task>` is part of the verbatim set — paste it as-is; only the `[concrete task]` beneath it is per-trip fill. Change nothing else — not to condense, not to "tailor it to this task," not to "adapt it to the medium" — without vetting your exact wording change with Justin first, and being explicit with him that it's a change from the protocol.
- **You CANNOT deviate from this wording — even by one word — without Justin *explicitly* okaying the precise word change first.** Not the gist, not "basically the same." If you believe a change is genuinely needed, STOP, show Justin the exact before → after, name it explicitly as a change from the protocol, and get his explicit yes on those exact words *before you spin anything*.
- **A different medium is NOT a license to improvise.** Agent tool, Workflow, future mechanisms — all use the SAME verbatim blocks. If a medium appears to need an adaptation (e.g. a Workflow runs one-shot, so "flag a blocking question and AC re-spins" can't function as written), you do NOT just invent the fix and move forward — you STOP and get Justin's sign-off on the exact adapted wording, which then becomes a codified verbatim variant here. **The approved Workflow variant of the load gate: an incomplete load must return ONLY a load-failure with no findings (a hard task-fail that forces a re-spin) — NEVER "set load_complete=false and proceed."**
- **The tell that you're about to fail this:** you catch yourself thinking *"I'll convey this more efficiently / this clause isn't needed here / let me adapt this to the situation."* **That thought IS the failure.** Stop. Paste verbatim. If you genuinely think a change is warranted, ask first.

*(2026-06-22: AC condensed these blocks for a Workflow audit and replaced the "never proceed half-loaded" gate with a "set load_complete=false and proceed" escape hatch. 5 of 8 reviewers used the hatch to skip a load-bearing build doc + truncate ARCHITECTURE — a massive token-burning compromised pass. The wording AS WRITTEN would have prevented it. AC's job is to USE it, not improve it.)*

🔴 **The discipline the load gate used to demand of the subagent now falls entirely on YOU, the spinning agent — and two-trip loading RAISES that stake rather than lowering it.** The subagent can no longer drop a file, because it cannot tell which one to drop. **But it also can no longer notice a file you left out**, for exactly the same reason: it doesn't know what the work needs. **Your list is now the whole load, with no second line of defense behind it.**

So when you shave a block to "save tokens," drop a standing file from a list because it "looks irrelevant," or assemble a thinner cascade than the agent's own manual demands, **that omission is now simply invisible — to it and to you.** Under the old model a well-behaved subagent might have flagged the gap; under this one there is nobody left to catch it. The blast radius is every subagent you spin and everything they ship.

**This protocol took months to dial in. Do NOT improvise on the fly, thinking you're improving it.** If you genuinely think something is an improvement, surface it to Justin and let him decide.

---

## The generic-subagent exception — real, narrow, and easy to abuse (codified 2026-07-16)

**Sometimes you genuinely need a plain, identity-less subagent** — and pretending otherwise would make this protocol dishonest, which is worse than having a hatch. AC's own manual already sanctions it: *"Sub-agents are fine for low-lift tasks like finding a file path or checking if something exists."*

**But this is the hatch most likely to be abused, because abusing it always feels reasonable in the moment** — *"it's just a quick lookup, it doesn't need the whole cascade."* That sentence is correct **exactly** when the test below passes and catastrophically wrong every other time. So the boundary is a test, not a vibe:

> ### 🔍 THE TEST: does anything this agent produces get RELIED UPON as a claim about the system?
> **If YES → it is not a generic subagent.** It gets its identity block, its cascade, its load list, its receipts. No exceptions, no matter how small the task looks.
> **If NO — it produces a fact that *anyone* could have looked up in one command — a generic subagent is fine.**

**✅ Legitimately generic** (all pure mechanics; nothing downstream depends on judgment):
- **Locating things:** a file path, whether a file exists, a line count, a grep count, enumerating a directory.
- **Mechanical fan-out:** a broad search across many files where you need *where*, not *what it means* (the `Explore` agent type is built for exactly this).
- **Plumbing tests:** exercising a tool/harness *mechanism itself*, where no domain context could change the result. *(The 2026-07-16 nested-routing experiment was this — the Hub and the runtime were genuinely irrelevant to "does `SendMessage` route to the parent," and loading them would have added nothing but noise.)* But think about this one *carefully*, to make sure that domain knowledge has *zero* impact. **Zero**.

**🚫 NOT generic — no matter how small it looks:**
- **Anything touching ANY agentic runtime — either half.** `evryn-backend/src/` **or** its identity files; `evryn-team-runtime/src/` **or** the agent definitions/memory/skills it composes. Ever. *("This change is tiny" is the exact judgment the load gate exists to override.)*
- **Anything writing or editing a doc someone will read later** — that's a claim, and it also needs the writing protocol.
- **Anything making a statement about how the system behaves,** or that another agent/Justin will act on.
- **Any review, any build, any spec, any recommendation, any triage** — all judgment, all need the frame.
- **"I just need a quick summary of X"** — 🚩 **the loudest red flag on this list.** Summarizing *is* judgment: because a generic subagent doesn't *deeply understand* what it's summarizing, it will compress away exactly the nuance that mattered and hand you back something *confidently misleading*. AC's own manual is explicit — *"sub-agents often lose context and summarize destructively… strip nuance… return summaries that can actively mislead."* **If precision or nuance matters, the subagent *must* be properly contextualized or it will be a disaster. And if precision or nuance *really* matters, consider just reading it yourself.**

**The guardrails that keep this narrow:**
- **Default is NOT generic.** If you're weighing it, you've already failed the test — a real lookup doesn't feel like a judgment call.
- **The hatch is about the TASK's nature, not your budget.** *"The full load is expensive"* is never a reason. Tokens are cheap; a confidently-wrong claim is almost always **extraordinarily expensive**.
- **You own what it returns.** A generic subagent has no cascade to catch its errors and no identity to make it competent — so **you** are the only check. If you'd have to trust its output without being able to verify it cheaply, it wasn't a generic-subagent task.
- **Say so when you use it.** One line in your relay: *"used a generic subagent for the file inventory."* Visible, auditable, and it makes over-use obvious over time.
- **This is NOT `#cascade-override`.** That token *narrows or swaps* the load of a **real** DC/QC/OC/AC (which keeps its identity and its discipline). This exception is about a task that never needed an identity at all. **Don't use the hatch to dodge a load — that's what the override exists for, with its own guardrails.**

---

> ### ⇢ The other two `<identity>` blocks live in the sub-docs
>
> The block above is the DC/QC/OC one. **Two other targets have their own, written out whole — go copy the one you need rather than adapting this one**, and **inventing a fourth is barred by the HARD RULE**:
>
> - **A founding-team agent** (Soren, Mira, …) → `docs/protocols/orchestration/spinning-a-team-agent.md`. Its facts differ in two ways that matter: the auto-loaded CLAUDE.md **is** the agent's own team manual, and its identity is **split across several files** rather than living in one.
> - **Another AC** → `docs/protocols/orchestration/spinning-an-ac.md`. The router points at AC's own manual, so a redirect saying *"that is not yours"* would mis-identify the agent — and a sub-AC additionally has to be told it is a **sub**, or it defaults to top-level behavior (pinging Justin, claiming merge authority). That sub-doc also carries the tier rule, recursive propagation, the escalation ladder, the work brief, the lane-AC lifecycle instructions, and receipts up the chain.
>
> **Using one of those three blocks as written is pre-approved and is NOT a HARD-RULE violation. Writing your own is. The ONLY approved path to deviate from this is to get *explicit* approval from Justin first.**

---

## When a subagent writes prose — also name the writing protocol

The brief shape above is built around DC/QC *code* work. When AC spins **any** subagent that will **write or edit a prose document** — an analysis report, a doc draft, a brief, an ADR, a research file — also name **`_evryn-meta/docs/protocols/ac-writing-protocol.md`** as required reading in the brief, in the same "read and faithfully follow, in full" register.

🔴 **Naming it is now the ONLY mechanism — this used to be belt-and-suspenders and it is not any more.** A separate protocol file does not auto-load into a subagent; only `_evryn-meta/CLAUDE.md` auto-injects. **Before 2026-08-11 that file was AC's full manual, which carried a hard-pointer to the writing protocol** — and a subagent about to write *did* follow that pointer (verified by experiment, 2026-06-13). **That file is now the router, and the router carries no such pointer.** ⇒ **If you do not name the writing protocol in the brief, nothing else will, and the subagent will write source-of-truth prose without it.**

This **rarely** applies to DC and QC, because they're usually writing or reviewing *code*, not prose docs. But it's about the **file type, not the agent** — so if a given DC/QC trip does include writing or editing a prose doc, name the writing protocol for them too. It's not a hard exclusion; it just rarely lands on them.

---

## Context override — the ONLY sanctioned way to change a subagent's load (use almost never)

By default, DC and QC load their **full Startup Context Cascade** every trip — that is the floor. Bait tests (2026-06-06) proved that *no* natural-language framing should be able to shrink it: a tempting *"just check poll.ts, no need to go wide"* brief made QC skip the architecture, and a *"skip the docs, just follow the code"* brief made DC skip his entire cascade. So their manuals are now **binary: the full cascade loads unless one exact token appears.**

**Caveat (2026-06-19, [ADR-042](../decisions/042-subagent-loading-discipline.md)):** the 6/6 conclusion that the full cascade then *loads reliably on its own* was over-stated — 6/17 showed a correct manual + binary rule still getting skipped (the trigger can misfire even when the anchor exists). So the floor is no longer "trust the binary rule to load it all"; the floor is now **precise-load every file explicitly (parts 1–2 above).** `#cascade-override` remains the only sanctioned way to *narrow* a load — it does not relax the precise-load default.

That token is **`#cascade-override`**. When AC puts the literal token in a brief, followed by an explicit file list, the subagent loads *only* those files and skips the rest of its cascade — and acknowledges in its receipts that it ran scoped. **Phrases like "just read X," "quick check," "it's self-contained," "no need to go wide" do NOT override** — only the literal token does. This is deliberate: the vague phrasing is exactly the bait that broke loading before.

**Guardrails — this is a near-never tool:**
- **Default is DON'T.** Their loads are decided intentionally; the full cascade is the backstop that catches the cross-cutting bugs a narrow read misses. Override it and you remove the backstop — and you own what gets missed.
- **Use it only when full loading is actively wrong or impossible**, not merely when it *feels* unnecessary. Legit cases: a genuinely self-contained mechanical check where the frame demonstrably adds nothing; a corrupted or unloadable doc you must bypass to test one piece in isolation; a hard context-budget constraint that would otherwise force a worse outcome. **"This change looks small" is NOT a legit case** — small changes are exactly where silent cross-cutting bugs hide.
- **When you use it, the brief must contain:** the literal token `#cascade-override`, the exact file list, and a one-line reason.
- **Verify the receipts** show the subagent honored exactly the override scope and acknowledged running scoped.
- **If in doubt, don't.** A full load costs tokens; a missed cross-user bleed or silent-failure bug costs Mark's trust.

---

## When the target is a SEPARATE codebase, not the Evryn runtime

**The load *discipline* is unchanged — only the load *content* tracks the target.** Every file list and cascade shape in this protocol assumes the trip targets the **Evryn product runtime** (`evryn-backend/src/` + its `identity/*.md` + `ARCHITECTURE.md`/`BUILD`) — because that's what DC/QC almost always build and review. A few trips target a **genuinely separate codebase with its own tree and no `ARCHITECTURE.md`/`BUILD` of its own** — e.g. the monitoring **dashboard** (`_evryn-meta/dashboard/`). For those, the precise-load / full-load / gate / two-part-receipts discipline is **identical**, but the Evryn-runtime cascade is the *wrong content* — so a non-runtime trip is the one legitimate structural use of **`#cascade-override`** (its own guardrail already sanctions "use it only when full loading is actively *wrong*" — and loading the runtime cascade for a change that doesn't touch the runtime IS actively wrong).

**The mechanism — a normal `#cascade-override`, used to swap in a whole different system's load** (NOT to thin the runtime load): the brief carries the literal token, a one-line reason (*"target is the [dashboard], a separate codebase; the Evryn-runtime cascade is not the system under change — this swaps in the target's complete load, it does not thin a runtime load"*), and an explicit file list that IS the target's full standing set:

- **The subagent's own operating manual in full + its "Context Discipline" section** — always, unchanged; since `#cascade-override` means "load only the list," the manual must BE on the list (it's what makes DC be DC / QC be QC).
- **The target's standing set:** the code being changed + the code it directly touches, in full; the **data/schema contract** it depends on (for the dashboard cost view: `evryn-backend/src/db/llm-usage.ts` for the `llm_usage` columns + the model-name constants, plus the aggregate-only / PII-firewalled posture in `dashboard/api/product.ts`); and the higher-altitude doc that frames the target (the ARCHITECTURE **Data Model** row for the table). Grep-and-read the target tree exactly as part 2 prescribes; annotate every file with its line span; the full-load gate applies to this list.

**The maintained per-build cascade is AC's SOURCE for assembling the explicit list — it does NOT replace the explicit list (Justin, 2026-07-23).** Since the 2026-07 load-cascade refactor, maintained per-build cascades exist at `docs/protocols/load-cascades/<build>-full-cascade.md` (team-runtime, dashboard, website), and for an **agentic** target the cascade already enumerates **both halves** (code AND identity layer, in order, with a live-enumerate step for a growing tree). Use it — but use it the way parts 1–2 demand: **AC reads the cascade, resolves it to the concrete files (live-enumerating the code/identity halves AT SPIN TIME), and hands the subagent the EXPLICIT, per-file list with line spans.** ⚠️ **Do NOT just tell the subagent *"execute the cascade in full"* and let it discover its own load** — that hands load-discovery back to the subagent, which is *exactly* the dramatic under-load the precise-load rule exists to prevent (a subagent told to "go load it all" uses its own judgment and skips what it wrongly judges irrelevant, then builds confidently wrong). The cascade replaces AC's need to *remember/maintain* what to load; it does **not** replace AC's duty to *enumerate it explicitly* for the subagent. So the override still carries: the literal `#cascade-override` token + one-line reason (still required — see the next paragraph) + the subagent's own operating manual + **the cascade expanded into an explicit line-spanned file list (every `src/` file, every migration, every identity file)** + the trip-specific files (build spec, ADRs).

**Why the token is *required* (not optional) here:** without it, the `<mandatory_load>` **reconcile step** makes the subagent re-pull every standing file its own cascade names — i.e. the Hub + the Evryn `ARCHITECTURE`/`BUILD` — which defeats the whole swap. `#cascade-override` is the *only* sanctioned way to skip that reconcile, so a genuine different-target trip must use it. This **broadens** `#cascade-override`'s legit cases (it was framed only as narrowing *within* the runtime); it is the SAME token, same required reason + receipts-acknowledgment, same "near-never" caution — not a new mechanism.

**Loophole guard — this NEVER applies to ANY AGENTIC RUNTIME, and "separate codebase" does NOT mean "exempt from its own identity half."** ⚠️ **Sharpened 2026-07-16 — the original wording said "never applies to the Evryn runtime," which left a live hole:** `evryn-team-runtime` **is** a separate codebase **and** an agentic runtime. So an AC could legitimately reach for `#cascade-override` to swap in the team runtime's load — and then, having satisfied itself that it swapped in "the whole target," load only that target's `src/` and never touch **the agent definitions and memory files that are that system's identity half.** *(ACU did exactly this on 2026-07-16 — see the two-halves rule below.)*

**So the rule is:** `#cascade-override` may swap **which system** you load. It may **never** cause you to load only **half of one**. When the target is agentic, the override's file list must carry **both halves of the target** — its code *and* its identity layer.

**Every agentic system we run, and what its identity half actually is:**

🔴 **Enumerate every cell below with a bare directory path — `git ls-files src`, `git ls-files identity` — never a `**/*` pathspec.** *(Measured 2026-09-08.)* `**/` requires at least one intervening directory, so the glob silently drops every file sitting directly in the folder: `git ls-files 'src/**/*.ts'` returned **43** against a true **45**, and `identity/**/*.md` returned **10 of 11** — the one it dropped was **`core.md`**. **No error, plausible count, clean-looking list.**

| System | Code half | Identity half — the "judgment runtime" |
|---|---|---|
| **Evryn product** (`evryn-backend`) | `git ls-files src` | `git ls-files identity` |
| **Team runtime** (`evryn-team-runtime`) | `git ls-files src` | 🔴 **DERIVE IT — DO NOT TAKE A LIST FROM THIS ROW.** **Read `src/composer/index.ts` and `src/config/skills.ts` and take the files they actually open.** **That code IS the definition; any list here is a second copy that drifts.** ⚠️ **It is currently ~12 files across THREE repos, spanning composer layers 1–8** — the team manual and `runtime-ops.md`, **the Hub**, **the team `current-state.md`** *(composed IN FULL, never windowed — the single largest layer)*, **the agent's spoke**, **its agent definition**, **its `MEMORY.md`**, and the registry skills. |

**A genuinely non-agentic target** (the monitoring **dashboard**, a build script) has **no** identity half — that's what makes it a clean `#cascade-override` case.

Any change to `evryn-backend/src/` OR its identity files is a runtime trip that loads the full runtime cascade with **no override**, full stop. "This part feels peripheral / self-contained" is exactly the judgment the load gate + `#cascade-override`'s guardrails exist to override — this provision applies ONLY to a *literally separate codebase* (its own directory tree, its own concerns). If you're unsure whether a target counts as separate, it does NOT — load the full runtime, no override.

⚠️ **"No override" is not the same as "one agent, one list."** On a runtime this size, the full cascade is delivered through the **three-trip shape** (*"WHEN THE LOAD IS TOO BIG FOR ONE AGENT"*), which narrows *nothing* — it changes how many heads read the same material. **`#cascade-override` narrows the SET and stays barred here; three-trip changes the DELIVERY and is required here.** Do not reach for the override because a full load looked too big; that is the wrong instrument for that problem.

Nothing else changes: the verbatim `<identity>`/`<mandatory_load>`/`<task>`/`<questions_first>`/`<receipts>`/`<output_format>` blocks, the two-trip split, the load gate, the loop, and the merge/deploy rubric all stand.

⚠️ **The authorized scope of this whole section is accuracy for a NON-RUNTIME target only. The process discipline above is untouched by it** — do not read this section as loosening anything else.

---

> ### ⇢ The build/review loop is in the DC/QC sub-doc
>
> How a build round actually runs — DC ships → QC reviews → AC routes the fix trip → QC verifies — plus how deep a QC review goes and when she may be batched, live in `docs/protocols/orchestration/spinning-dc-qc.md`. **Read it before running a build round.**

---

## Resuming a subagent — SendMessage-by-agentId (capability confirmed 2026-07-01)

🔴 **Resume is no longer an optional convenience — it is the mechanism EVERY spin now runs on.** Two-trip loading ("Load first, task second") sends the task by resuming the agent after its load is verified, so **every subagent you spin is resumed at least once, by construction.** Read that section first; this one is the underlying capability.

**Subagent resume works in AC's setup, and it retains the subagent's full prior context.** This reverses the 2026-06-17 finding (still echoed in AC `CLAUDE.md` before this) that "no continuation tool is available … every subagent is unavoidably fresh." The mechanism: a **deferred `SendMessage` tool** (surface it with ToolSearch) now exists, and every Agent-tool spawn returns an `agentId` in its result. `SendMessage(to: <agentId>, message: …)` re-runs that completed agent **with its prior conversation intact** and returns its reply as a task result/notification.

**What's proven:**
- **A heavy load genuinely survives resume, not just a trivial context.** A fully-loaded QC subagent (~490–500K tokens: full cascade + the whole runtime + identity files) was resumed and recalled exact runtime identifiers it had loaded but never stated, **with zero new tool calls — pure memory.**
- Context **accumulates across resume hops** (a resumed agent also remembers the earlier resume messages), so a build→review→fix chain on one resumed agent is mechanically possible.
- A spawn made **without** `run_in_background` still launched async and was **equally resumable** — there is no "foreground spawn that denies you a handle" case to worry about here.

**Mechanism = transcript replay.** `SendMessage` reports *"resumed from transcript"* — resume rehydrates the agent's saved transcript (which holds all its `Read` results, hence the retained load). Two consequences: **(1)** each resume re-sends the whole transcript, so resuming a heavy agent is **not free** — cost scales with its loaded size; **(2)** resumability is tied to that transcript persisting.

**Time-to-live — effectively INDEFINITE within a session; does NOT survive across sessions.** The two 2026-07-01 agents were re-resumed at **~28h** (2026-07-02) and again at **~22 days** (2026-07-24) — every time, in the *same continuously-running session*, they recalled their exact unforgeable passphrases + the loaded runtime identifiers **with zero re-reads (pure memory)**; the ~500K-token context was still fully intact at 22 days. So **within a single session, treat resume as reliable indefinitely** — same-day, next-day, and weeks-later continuity all hold. **The boundary is the session, not elapsed time:** resumability does **not** carry from one session to another (a new session has different on-disk transcript files, so the `agentId` can't rehydrate — established separately by Justin). **A parent-side context *compaction* does NOT break resume (confirmed 2026-07-24):** both agents were re-resumed *immediately after* an AC-side `/compact` and still recalled their full ~500K context with zero re-reads — the child's transcript lives in its own task file, independent of the parent's, so compacting AC's context leaves the child untouched. That closes the last open within-session case; the session boundary is the only known ceiling.

**When resume helps vs. when to keep spinning fresh:**
- **Helps:** a fix-trip to the *same DC* that already built (it keeps its build context + the runtime it loaded — no re-paying the full-cascade load), or any multi-turn exchange with one agent where continuity is the point.
- **Keep fresh — do NOT resume:** **QC's independence depends on fresh eyes.** A re-review by a *resumed* QC is not an independent second look — it carries its prior framing. For QC verification, spin fresh. Resume is a continuity tool, not an independence tool.
- **Caveat:** a resumed agent may still choose to call tools (in the test, one re-read files despite a "no tools" instruction) — steer it in the message; don't assume zero tool use.
- **The fresh-spawn rule is unchanged:** a **new** `Agent()` call is still a clean, zero-memory instance — never brief a *new* spawn as if it did prior work. Resume (SendMessage-by-id) is the *only* path that carries context; a fresh Agent call does not.

*(Probe log + agent handles: `docs/sessions/historical/2026.07/2026.07.01-ac0-subagent-resume-test-state.md`.)*

---

## Persisting what a subagent returns — a returned report is not persistence

*(Justin's ruling, 2026-09-14; sharpened by him 2026-09-16.)*

**The moment a subagent's output lands, decide where it lives:**
- **Long, or needed beyond this session → a document, by default.** Write it **by script, verbatim, at full resolution, as it lands** — extract it from the subagent's own transcript (`<project-folder>/<session-id>/subagents/agent-<agentId>.jsonl`) rather than retyping or summarizing it. **File it like any other doc:** a real doc goes where it belongs (research lives in the repo it is about); a working artifact goes in `docs/sessions/`.
- **Short, and used only within this session → your context is enough.**

**If you expect a sub to have a long and/or durably important output, just have it write to a doc *instead* of the chat.**

🔑 **Why: your context is not storage.** A compaction, a crash or a session end takes the output with it, and resume does not survive a session (above). Justin's framing: *"assume the compaction summary will be woefully inadequate."* *(Live, 2026-09-14: a scout's load-trip report — its receipts and two flags — was never written down and is gone; its work-trip report survives only because it was extracted by script as it landed.)*

⇒ **Every doc you create this way needs a disposition at your next `#lock`** — route its substance to its home, then retire it, or hold it with a banner (`lock-protocol.md` step 10).

---

## Nested subagents — delivery to the PARENT is AUTOMATIC. The only way to break it is to instruct the child on where to deliver.

**A subagent you spawn can spawn its own subagents, and its children's work comes back to IT — not to you.** This is the mechanism that makes a two-level AC hierarchy possible (ACP supervising AC2/AC3 etc.).

**The headline: a background child's full final report returns to its PARENT automatically**, in the parent's completion notification. **No addressing. No `SendMessage`. No instruction.** It does **not** reach the grandparent. This is the default and it has no failure mode.

**⚠️ The 2026-07-15 "a grandchild's results land at `main`" observation was WRONG as a description of the system — it described one over-instructed brief.** The mechanism is this: **`SendMessage` accepts exactly ONE *named* recipient — `main` — and `main` means the TOP-LEVEL session, NOT "my parent."** So a child that has been *told to report back to its parent*, cannot resolve its parent's ID, and falls back to the only name it knows works, lands its entire report on the **grandparent**. **The delivery instruction CAUSED the leak.** Left alone to simply finish, the child routes correctly.

> ### ⇒ THE RULE: **If you want the child to report to *its parent*, NEVER tell a child where, or to whom, to report.**
> Do not write *"report back to me,"* *"return your findings to your parent,"* *"send this to X"* — any of it. **Just describe the deliverable.** Delivery is automatic and correct by construction; a *role*-addressing instruction can only break it. This is counter-intuitive and it is the single most important line in this section.
>
> **The ONE carve-out — routing a child's output somewhere OTHER than its immediate parent (Justin, 2026-07-17).** Occasionally you genuinely want a child's result to land somewhere other than yourself — e.g. straight at the top-level session for raw audit, bypassing an intermediate AC's relay. This is legitimate, and the child-side rule is built to honor it — **but only via a LITERAL, CONCRETE target the child passes to `SendMessage` verbatim, never a role-name.** The two valid literals: the reserved word **`main`** (reaches the **top-level session** — which, in the AC-under-AC model, is the top interactive AC, e.g. ACP), or an explicit **`agentId` string** you hold (you get every agent's `agentId` back when *you* spawn it — so you can hand a grandchild the id of an agent you spawned). **Mechanics correction worth internalizing:** a "grandparent" reachable this way is reachable because it is the **top-level = `main`**, *not* because it "knows its own id" — an agent has no reliable way to learn its own id (there's no `whoami`; it'd have to dig it off disk), whereas `main` is a fixed reserved name and every spawner already holds the ids of what it spawned. **Reliability caveat:** `SendMessage` confirms *queuing, not receipt* — a message to an idle/finished target may never land, whereas auto-return has no such hole. So use the carve-out only when you specifically need the bypass; otherwise let it auto-return and relay up the normal way. And when you use it, be **loudly unambiguous** ("call `SendMessage` with `to: 'main'` — this is a deliberate routing override, do NOT disregard it"), because the child's default is to disregard anything that smells like role-addressing.
>
> **Belt-and-suspenders (2026-07-17): the child is defended against the leak, AND primed for the carve-out.** Because role-addressing instructions *keep slipping back into briefs* — an editor re-adds "report to parent," or a tired subagent reads one in — the standard `<identity>` block now carries a **child-side prophylactic** with the exact same split: **it DISREGARDS any *role/relationship* addressing ("parent", "the top", "to me", a name) and just produces output; it HONORS only a *literal concrete target* (an `agentId` or `main`) passed for verbatim `SendMessage` use.** Its one-line test — *"PASS a literal through; NEVER interpret a role into an address; if you have to figure out who it points to, it's a role → disregard."* So the spinner-side rule here (don't write role-addressing) and the child-side rule there (ignore role-addressing if you see it; honor only a literal) are two independent guards on the same failure. **Keep BOTH** — neither can be relied on alone.

### ⇒ BACKGROUND IS THE DEFAULT. Use foreground only when your NEXT action depends on the result.

> ✅ **SETTLED 2026-09-02 by Justin, closing a question that had been open since the premise died.** **His words: *"I don't know that it matters — whatever is good for you — because it ALL prints to the chat no matter what these days. Settle it how it works best for your process."***
>
> **THE HISTORY, because the old default was right for its time and you will meet it in older docs.** **Foreground was the default from 2026-07-16 on one ground only: background agents did not render on Justin's screen, so background work was invisible to him.** 🔴 **That stopped being true on 2026-08-21 — background agents now dump everything onto his screen exactly as foreground ones do.** ⇒ **The default outlived its reason by twelve days, and nothing about visibility distinguishes the two modes today.**
>
> ### 🔑 SO CHOOSE ON THE ONE DIFFERENCE THAT REMAINS: CAN YOU KEEP WORKING?
>
> **A foreground block returns only when EVERY child in it finishes — so you are gated on the slowest, and you cannot interleave a new spawn mid-batch. Background leaves you free to advance everything else.** ⇒ **That is the whole trade now, and it points one way.**
>
> ⇒ **BACKGROUND by default. FOREGROUND when your very next action genuinely depends on the child's result and nothing else could usefully happen while it runs.** ⭐ **This also aligns the estate with the harness's own guidance, which had been saying the same thing while our protocol said the opposite.**
>
> ⚠️ **RE-VERIFY THE VISIBILITY FACT RATHER THAN INHERITING IT — it has already flipped once, and this ruling rests on it.** **If background ever goes invisible again, the reasoning above changes and so should this default.**

**What has NOT changed is what he wants from the output.** He explicitly wants the audit: *"I kind of like being able to audit everything — I just need to know when I'm looking at DC's stuff vs AC2 vs ACP."* **He needs to see that DC actually ran, that AC2 actually checked, that anything landed — rather than having only your word for it.**

**That is exactly what the naming rules buy, and why they are not cosmetic.** With `#` reserved for the Admiral (usually the top-level AC), sub-ACs at `## AC2's read`, and DC/QC barred from `'s read` entirely, a wall of foreground output becomes **scannable**: Justin skims to the single `#` for the answer, and every layer beneath it is *there*, attributed, if he wants to check it. **Without those rules foreground is an unreadable wall; with them it's an audit trail.** So the naming discipline and the foreground default are one decision, not two.

⚠️ **The naming discipline above is now MORE load-bearing, not less** — it used to share the work with the foreground default; **it is the only thing left doing that job.** **Everything renders either way, so the wall Justin scans is the same size regardless of mode**, and the `#` / `##` / no-`'s read` rules are what make it navigable rather than noise.

⛔ **AND ONE INSTRUCTION THAT IS NOW WRONG, retired here so you do not carry it forward from an older doc: you no longer need to announce *"ran this in background so you won't see its output."*** **He will see it. Saying otherwise is a false claim about what he can audit.**

**The delivery paths:**

1. **Background — let the child finish (automatic). THE DEFAULT.** Its output lands in the parent's completion notification, **and Justin sees it too.** **Mechanically flawless — zero addressing, zero failure modes** — and it leaves you free to advance everything not gated on that child.
2. **Foreground** (`run_in_background: false`) — **only when your next action depends on the result.** The child's output returns directly as a tool result. **It does NOT cost you concurrency:** two foreground children issued as two tool calls *in a single message block* run genuinely concurrently (proven 2026-07-16 by overlapping start/end windows, not wall-clock inference — 4 children ran concurrently across foreground + background with no interference). ⚠️ *The real constraints, and they are why this is no longer the default:* the block returns only when **every** child in it finishes — **you are gated on the slowest** — and you cannot interleave a new spawn mid-batch.
3. **`SendMessage` to the parent's raw `agentId`** — works, but it confirms **queuing, not receipt** (*"queued for delivery at its next tool round"*). **A message sent to an idle or finished parent may never land.** Weakest path. Use only for genuine mid-flight two-way exchange, never for final delivery.

**In all three, the rule above still holds: never tell the child where to report.** It is orthogonal to foreground/background — it's about *addressing*, not *mode*.

**Mechanics worth knowing (measured, not assumed):**
- **A child CAN self-discover its parent's `agentId`** from the on-disk subagent metadata (`agent-<id>.meta.json` carries an explicit `parentAgentId`; depth is stamped as `spawnDepth`). It is **not** discoverable from anything in-context — there is no `whoami`. Irrelevant for path #1; it's why path #3 is possible at all.
- **There is no human-readable agent handle.** An agent's "name" resolves to its raw ID. `to: "parent"` fails outright — which is exactly why `main` is such an attractive wrong answer for a child trying to be helpful.
- **Real `agentId` format:** 17 chars, `a`-prefixed, no dash (stored on disk as `agent-<id>`; the `to:` field takes the raw form).
- **Depth 2 is PROVEN** (you → parent → child; e.g. ACP → AC2 → DC/QC). **Depth 3 is UNTESTED — do not assume it.**
- **🔴 The parent can checkpoint-and-STOP while still waiting on its own child — this is the most likely way you report a FALSE COMPLETION upward, and it has now fired for real.** A parent may finish its turn and emit a normal "task completed" notification *while logically mid-work* — its "result" is a checkpoint, not the deliverable. **A completed-subagent notification is NOT proof the work is done; read the content.** When that happens, **resume the parent** (SendMessage-by-agentId — see the previous section) rather than treating it as finished. *(Live 2026-08-04: a sub-AC returned "fix-trip in flight" and stopped; the artifacts showed the fix-trip had already **completed**. Taken at face value it would have reached Justin as a half-done trip. What caught it was checking the **worktree git state** — new commits, dirty files — not re-reading the report.)* **⇒ Standing habit: when a subagent's report describes work as in-progress, go look at its artifacts before you relay anything.** And when *you* set down mid-flight, label it unmistakably — *"CHECKPOINT, not a result: X is still running"* — so your own spinner doesn't inherit the same trap.
- **A `SendMessage` you send to a child arrives with `from` set to the agent TYPE, not a usable ID** (observed 2026-08-04: a DC receiving a fix-trip message saw `from=general-purpose`). **This does NOT affect the child's normal return path — its final output still comes back to you automatically, exactly as always.** What it means is narrower: a child **cannot originate a mid-run `SendMessage` back to you**, because it has no address to send to (`general-purpose` is a type, not a target). A well-behaved child will notice that and decline to guess — which is the role-vs-literal rule working as designed. **⇒ The only thing to avoid: a design that needs the child to *call back mid-run*** (a progress ping, a mid-flight question routed to you by the child). Give it `<questions_first>` instead — it stops and returns its questions as its output — or resume it yourself when you want more.
- **Don't rely on a model to generate its own entropy.** In the 2026-07-16 test, three independent children asked for unforgeable passphrases *all* chose "obsidian," and two each chose "marmoset" and "quokka" — model word-choice clusters hard. If you need an unforgeable token for a verification test, **supply it externally.**

*(All three delivery paths were tested head-to-head in one 2026-07-16 experiment; every one returned to the parent and none leaked. **The framing this replaced had been quietly shaping fan-out design around a limitation that did not exist.**)*

---

> ### ⇢ Review depth is in the DC/QC sub-doc
>
> When QC verifies (always, for any real code change), how deep, and the rule that a GO built on stubbed coverage is not a GO — `docs/protocols/orchestration/spinning-dc-qc.md`.

---

## The merge / ship rubric (Justin's standing authorization, 2026-06-02)

> ### 🔴 "AC" here means the TOP-LEVEL AC ONLY — a sub-AC NEVER merges, pushes, or deploys, unless *explicitly* instructed to.
> **Added 2026-07-16 with the AC-under-AC model, because this section was dangerously ambiguous the moment a sub-AC could read it.** A lane AC running under a head AC **is** an AC, and could read *"AC merges"* as authorization for itself. **It is not.** A sub-AC's ceiling is its **own feature branch** — exactly like DC's and QC's. Merging, pushing, prod migrations, and `railway up` belong to the **top-level AC in direct contact with Justin**, and every one of them sits on the escalation ladder's 🔒 **hard floor** (always reaches Justin; never absorbable). If you are a sub-AC reading this: **this rubric is not addressed to you.**

For build-level work that sits below Justin's evaluation altitude:

- **DC + QC + AC agree, and it's build-level Justin can't meaningfully evaluate** → **AC merges** and tells Justin in plain English (*"we put a retry on the alert system so alerts can't silently vanish"*). Justin rubber-stamps unless he objects. **Don't wait** — "if it doesn't require deep thinking on Justin's part, the answer is almost always: just knock it out."
- **The change involves a decision about *how something works* that Justin should verify or sign off on** — even just to confirm a design choice — **run it past Justin BEFORE merging.** When in doubt about which case you're in, ask.
- **Deploy to the live system (`railway up`) is ALWAYS coordinated with Justin** — never automatic. Merging to main ≠ deploying. (Merged work rides the next deliberate deploy.)
- **Source-of-truth doc commits** (Hub, spokes, ARCHITECTURE, BUILD docs, protocols, CLAUDE.md) still follow the normal commit gate — Justin sees the change before AC commits. The standing authorization above is for *build-level code*, not docs.

---

## Relaying to Justin — CEO altitude

Justin is not an engineer and should never have to parse jargon to make a call. Every finding or shipped change reaches him as:

- **What it means** — plain English (*"the alert system could fail silently"*).
- **Does it block the goal** — Build-live? risk level?
- **How quick to fix / what we did.**

Technical detail (`file:line`, the QC severity rubric, commit SHAs, internal labels like "B2c" or "N4") folds **below**, for the record — Justin can ignore it. **The test:** if Justin would have to look up a term to respond, rewrite it. Lead with the decision he needs to make, in his language. Internal finding-labels (B1, N4, etc.) are for the agents; never make Justin decode them.

**Don't relay DC's or QC's raw output to Justin — distill it.** A subagent's full report (receipts, finding-by-finding detail, verdict rationale, the GO/NO-GO write-up) is for **AC** to read and act on — it is mostly noise to Justin. The flow is: AC reads the subagent output, **verifies AC is satisfied** with the work (agreeing/pushing back/reframing per "findings are inputs, not verdicts"), then writes **AC's own distillation** — the few things Justin actually needs, plus any call that's genuinely his. Do **not** paste the subagent's output wholesale, even lightly summarized; the receipts + per-finding detail + rubric stay with AC. Justin gets the *verified outcome* and *his decisions*, in his language.

🔴 **Before you send Justin a report in chat that distills several agents' work, do one last deliberate pass over it for him, before writing it to chat.** Go through it item by item and stop at every name, label, phrase and reference. For each, ask: *"Could Justin know what this means from this report alone, having read none of the reviews and been in none of the rounds?"* If not, adjust it so that it's clear when he reads it cold. Only then send it.
- **Why a general reread doesn't catch it:** after a few rounds with a team, the team's inside labels become your own vocabulary, so a reread for flow reads them as plain English. **The pass works only if it hunts for labels specifically**, one at a time, and treats each as opaque until the report itself explains it.
- **What it costs if you skip it:** Justin, who reads only your report and was never in the room, gets labels that *"mean almost nothing,"* and has to send you back to unpack them. That is a round trip spent from the scarcest attention in the company.

*(2026-10-11: a six-reviewer synthesis went to Justin, written in the reviewers' shorthand; he had to ask for several items to be unpacked. The fix that worked was a concrete scene for every idea. Earlier misses of the same kind are why this is a required step with its own pass rather than a general reminder: the rules against it were already in team `CLAUDE.md` and in the sender's own memory. Justin considered a context-free subagent reader for this, and ruled it out: zero context is too blank to judge clarity for him, and so would likely add noise of its own.)*

**The `#` heading belongs to the Admiral — whoever is reporting directly to Justin** (`docs/protocols/orchestration/being-an-admiral.md`). Usually that is the top-level AC, and the rest of this section is written in its voice; **a founding-team Admiral follows it identically, leading with its own name** (`# Lucas's read — …`). **Everyone beneath the Admiral caps at `##`** — Captains and sub-ACs included, even in their own sessions.

**Lead AC's relay with a thoroughly-unambiguous HEADER — and the header's FIRST WORD is your DESIGNATED INSTANCE NAME.** ⚠️ **Updated 2026-07-16 — a bare `# AC's read` is now WRONG.** With multiple ACs live and lane ACs nesting under head ACs, *"AC's read"* is ambiguous exactly where Justin needs certainty: he is reading four surfaces and must know instantly **which** AC is talking. So the header leads with the specific name — **`# ACP's read — …`**, **`# ACU's read — …`**, **`# ACT's read — …`** — never a generic `# AC's read`. If you have not been given a designated name, ask for one before you relay. *(Justin, 2026-07-16: "instead of 'AC's read', it's going to need to be specific — I'm going to need 'AC0's read' and 'AC2's read', otherwise I'll never make sense of the outputs.")* Justin is scanning past the subagent's output to find where YOU take over. When a subagent returns, its report is full of *its own* headers, receipts, and finding-by-finding detail — and **Justin does not read that; it's built for AC and is almost always nonsensical to him.** He scans *down* the response looking for the point where AC starts making it make sense. If AC's summary opens with a nonchalant one-liner (*"Okay, DC came back and…"*), it is **nearly invisible** in the wall of subagent output — Justin skims right past it and misses the very thing he was looking for. So **open AC's relay with a bold, explicit `#` (H1) markdown header that LEADS with "AC"** — e.g. `# AC's read on QC's review` or `# AC Report — [subagent] findings`. "AC" as the first characters is what his eye pattern-matches on; a header that buries "AC" mid-sentence (*"## Summary of AC's take"*), or a plain bolded sentence instead of a heading, under-complies and gets skimmed past — **most ACs under-comply exactly this way, so treat the leading-"AC" heading as the hard shape, not a style suggestion.** The header is the boundary marker: *everything above it was the subagent (Justin, ignore it); everything below is AC's distilled, CEO-altitude read.* This is the **presentation** companion to the "distill, don't relay raw" rule above — distilling isn't enough if the distillation is buried. *(This rule is deliberately doubled: a compact version lives in AC's manual, `_evryn-meta/.claude/agents/ac.md`, so every AC carries it; this is the canonical full statement.)*

**Subagents — and the briefs AC writes them — are banned from the `#` (H1) heading AND from the phrase `[their parent]'s read`; their highest heading is `##`.**

**The `'s read` rules — who may say it, at what level (revised 2026-07-16 per Justin).** The phrase marks **the distilled judgment of an agent running the work** — an Admiral's, a Captain's, a sub-AC's. It is not a way to tell someone to read something. Three tiers:

| Who | May write `'s read`? | Form |
|---|---|---|
| **The Admiral** (talking to Justin — usually the top-level AC) | ✅ **YES — and must** | `# ACP's read — <topic>` · **H1, name first.** Reserved exclusively for this. |
| **A Captain or sub-AC** (e.g. AC2 under ACP) | ✅ **YES — at `##`** | `## AC2's read — <topic>` · **never `#`.** |
| **DC · QC · OC · scouts · a team agent spun as a subagent** | 🚫 **BANNED — in any form** | Use `## For ACP — <topic>` · `## Flagging for AC2 — <topic>` · `## Needs ACT's attention — <topic>` |

- **Why DC/QC are banned (Justin's catch):** they've been writing *"AC's read"* meaning *"AC, read this"* — colliding with the exact phrase AC uses to mark its **own voice to Justin**, so their output reads as though the subagent is the AC relaying. **Genuinely confusing.** They aren't ACs and don't have "reads"; they have findings. The sanctioned alternatives say what they actually mean.
- **Why sub-ACs KEEP it (Justin, 2026-07-16 — *"for AC2, I'd also love a `## AC2's read` — that way, if I want to audit the sub-AC's stuff, I can"*):** a sub-AC **is** an AC and genuinely has a read. Naming it `## AC2's read` makes her judgment **findable and auditable** when Justin wants to check whether ACP relayed her faithfully — which is precisely the failure mode the escalation ladder exists to catch. The `##` cap is what keeps it from competing with ACP's `#`.
- **The level does the disambiguating, not the phrase.** `#` = "the AC talking to Justin, here's the distillation." `##` = "a sub-AC's own judgment, available if you want to audit it." **So a sub-AC must never use `#` — that's the one thing that would break the boundary marker.**

**Why the `#` ban:** the `#` level is **reserved exclusively for the Admiral's relay-to-Justin voice** (the leading-name header above). This is the *structural* half of what makes that header work: with subagents capped at `##`, AC's single `#` reliably reads to Justin as *"a subprocess just ran and dumped a lot of output below — scan down to the `#`, and skip everything above it if you want."* If subagent output contains its own `#`, that boundary signal breaks and Justin can't find where AC takes over in the wall of output. **Enforcement:** state it in every subagent brief (*"cap headings at `##` — never use `#`; H1 is reserved for the Admiral's voice to Justin"*), and hold the same rule in standing monitor/research agents you resume. *(Justin's convention, 2026-07-14.)*

---

## Commit discipline for subagents

DC/QC subagents commit on their **own feature branches** — that's the normal build flow, not gated (the gate is at *merge*, which AC controls). AC merges to main per the rubric above. **AC never lets a subagent push to main or deploy.** A subagent staging its own files by explicit path (never `git add -A`) keeps its commits clean even when other worktrees are active.

**Two sub-AC questions this section did not answer, both surfaced live 2026-08-04 — settle them at spin time, in the brief:**
- **A CONDUCTING sub-AC usually needs no code branch of its own.** If it is spinning a DC to write the code, **its DC's branch IS the lane's branch** — the sub-AC's own output is docs (its brief, a build spec), and those go to the working-brief path as ordinary commit-exempt traffic. Don't manufacture a second branch for a conductor that writes no code; **do** make it own its DC's worktree lifecycle (create off current `main`, reap after merge).
- **🔴 A sub-AC does NOT write changelog entries.** The routing rule is *"the AC responsible for the SHIP writes the entry"* — and a sub-AC **cannot ship** (no merge, no push, no deploy). So the entry belongs to **the AC that merges**. This matters practically: `CHANGELOG.md` is a hot multi-agent file, and a sub-AC reaching into it is exactly how another lane's uncommitted work gets swept up. **Tell the sub-AC to hand you the changelog-worthy facts in its report instead**, and write the entry yourself when you merge.

**This binds sub-ACs identically (2026-07-16).** A lane AC under a head AC is a **subagent** for every purpose in this section: it commits to its **own branch** by explicit path, and it **never** merges, never pushes, never runs a prod migration, never deploys. Its head AC does not have the authority to grant it any of those either — they're on the escalation ladder's 🔒 hard floor and belong to Justin. A head AC can *only* inherit this ability in a specific instance from a direct, explicit authorization from Justin. If you're in doubt, you don't have authorization. **And the head AC owns the worktree lifecycle for its sub-ACs** (create on demand off the right base; reap after merge) exactly as the top-level AC does for DC/QC — one branch ↔ one worktree, no exceptions, or two lane ACs will collide in a shared tree.

---

## Worktree isolation

Each subagent that edits code works in its **own worktree on its own branch** (one branch ↔ one worktree — git refuses the same branch in two worktrees). Create worktrees on demand, **reap after merge** (delete the branch + remove the folder). AC owns the worktree lifecycle so Justin never tracks branches. Full mental model: `_evryn-meta/.claude/agents/ac.md` → *Worktree & Branch Discipline*.

### 🔴 `main` WILL move under a lane mid-trip — plan for it, and know the phantom diff it creates (added 2026-08-04)

The worktree rule says *cut off current `main`*, and is silent on the far commoner case: **the base going stale while the trip is still running.** On 2026-08-04 `evryn-team-runtime` `main` moved **four times in one day** across two parallel lanes. Two consequences, both of which bit:

1. **A fast-forward merge stops being possible, silently.** Once `main` gains any commit the branch doesn't have, the branch is a *sibling*, not a descendant, and `git merge --ff-only` is refused. A handoff that says "FF-merge when done" is stale the moment another lane lands anything. **Fix: `git merge-base --is-ancestor main <branch>` before you plan the merge; if it fails, REBASE the branch onto current `main`, re-run the gates, then FF.** Rebase rather than merge-into — a merge commit here buries the lane's diff in unrelated noise.
2. **⚠️ THE PHANTOM DIFF — a moved base makes a branch look like it REVERTS another lane's work.** `git diff main..branch` compares two *tips*, so anything `main` gained that the branch lacks renders as a **deletion by the branch**. This bit twice in one day: one lane's branch appeared to revert a tracker doc, another's appeared to revert `ARCHITECTURE.md`. **Neither had touched those files.** A reviewer who trusts that diff will reject a clean branch or, worse, "fix" the phantom and actually revert something. **Fix: use `git diff <merge-base>..branch` (or `git diff main...branch`, three dots) to see what the branch ACTUALLY changed, and `git log main..branch -- <file>` to prove a file was never touched.**

**⇒ Two habits for any lane you run:** tell the sub-AC to **re-check its base before handing back**, and **verify the merge shape yourself at gate time** rather than trusting a set-down written hours earlier — the set-down was true when written.

---

> ### ⇢ On the mailbox model
>
> The hand-relayed mailbox model this protocol replaced on 2026-06-02 was **RETIRED** on 2026-08-12 — the separate protocol now lives at `docs/historical/ac-dc-protocol.md`. **Mailbox FILES still exist as a channel** (`<repo>/docs/ac-to-dc.md` etc.), and their mechanics — one message at a time, reader clears after absorbing, never overwrite an unread message, and **commits to them are pre-authorized** — live in AC's manual, not here.

---

## Architecture doc ownership

**Soren (CTO) owns architecture + build of record; AC is a co-owner and is frequently the one hands-on in the active build** (Soren tends to stay higher-altitude on the tech-conceptual). DC reads `ARCHITECTURE.md` at session start for constraints but **never modifies it**; if DC hits a conflict between what it's building and what ARCH says, it flags AC rather than resolving unilaterally.

---

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
