# Stopgap loads

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** how to load a seat on a **stopgap**: part of a file the seat normally reads (usually current-state's appendages or a memory's newest notes) is replaced by a short brief that summarizes it. **Status: DRAFT for Justin's signature** (its signed line will read: *Signed by Justin, <date>.*). The record of how each rule was reached is the rewrite lane's Log, `evryn-team-workspace/shared/projects/helm/2026/2026.12.01-orchestration-rewrite/2026.12.08-rewrite-captain-launch-request.md`.
>
> **Who reads it:** the stopgap brief's writer (§2–3); whoever builds or checks a launch that cuts a seat's load (§4); the VP. **The seat being loaded doesn't read it:** its start line carries what it needs (§5).
>
> **Why it's strict:** three things go wrong here silently: a ruling stretches past the seat it named; a summary goes stale as its files grow; and nobody can tell from the text whether a brief is right. Every rule below answers one of them.

---

## 1 · When, and on whose word

- **First, ask whether to use a stopgap at all.** If current-state or a memory has grown so large that seats have to re-spin too often, the real fix is a standup or a consolidation. A stopgap is for when that genuinely isn't practical.
- **Justin's signature on this protocol is the standing go** for any seat whose stopgap brief already exists and passes §4. A brief that doesn't exist yet can't pass §4: if the seat kind has never had one, that's a new kind of stopgap (below); if it has, the refresh is written first (§2), then checked.
- **These need his named yes**, recorded verbatim in the day's check-in Log, naming the seat:
  - a new kind of stopgap (a seat kind with no brief yet, or a cut of a file no brief covers);
  - a launch that fails a §4 check;
  - a seat that §6 has sent back to its full load.

  A ruling covers only the seat it names; open it at its source before you act on it. **Without his yes, the seat loads its full cascade.** It's *always* better to have a full load than a lobotomized zombie, but this protocol exists because often a *properly* cut load is better still.

## 2 · Who writes a brief

**Justin vets the writer, not the brief's text, so every brief's header says who wrote it and on what load (§3).**

- **A first brief:** a seat that has read whole, in the session writing it, every part the brief cuts, with its own load verified by script, and that genuinely understand's the loading seat's job (it's easy to go invisibly go wrong with this. To know their job, the writer of the job must be fully loaded *as* that seat would be. Anything less will make it *confidently wrong*). Each seat kind must get its own brief.
- **A refresh:** the outgoing seat, after its packout, if it has room; otherwise its successor would need to do the full load and write the stopgap brief. The writer must have held the brief it refreshes and be the seat kind it serves, loaded as it would be **to do the job**.
- **Unless the outgoing seat is *itself* fully loaded, a from-scratch brief is never the outgoing seat's job.** When the next brief must be written from scratch (§3: the sixth, or a writer who had to go back to the source), the outgoing seat says so in its handoff, and the VP has a fresh seat of that kind, on its full cascade, write it as its first job, by the first-brief rules above. No seat near its packout can hold every cut part whole.
- **Open every ruling the brief relies on at its source.** Name any you took as relayed in the header's "Not read."

## 3 · Writing a brief

**Use this header, filled in:**

```
# Stopgap <Seat> Load <date>
> Truncation check: the last line of this file should read FULL FILE LOADED.
> Coverage: summarizes <file> lines A–B [and <file> lines C–D], as of commit <git rev-parse --short HEAD, taken when you read the cut parts>. [B is the last line above the file's canary, never the canary line itself: new entries are added above the canary, so the first one lands at B+1.]
> Carries: <the previous brief's path>, word for word below. [A first brief writes "Carries: none".]
> Cuts: Cut 1, under stopgap-loads.md. <file>: read ONLY lines 1–M (<part>, through its marker line "<marker>"); do NOT read lines M+1–B (summarized here). [One line per cut.]
> Job: <the loading seat's job this brief was judged against>.
> Left out as not bearing on the job: <every topic the cut parts hold that this brief drops, a few words each, so the seat knows what exists to search for>.
> Writer: <seat> (session <id>). Load: <its load>, verified <n/n> by <verifier>, <when>. Read whole for this brief: <the cut ranges, or the diff since <commit>>. Not read: <anything that bears on the job, and any ruling taken as relayed>.
> Next refresh: the outgoing seat at its packout, if it has room; otherwise its successor.
> Ends: when a cut file is rebuilt, on Justin's word, or when a gap costs a seat competence (stopgap-loads.md §6).
```

- **Write from whole reads of the cut parts, never from another brief's summary.** A summary of a summary loses more each round.
- **Judge every entry against the job in the header.** A brief written for one job doesn't cover another.
- **Compress by relevance:** cut true noise; summarize ancillary material; **keep highly relevant material near-losslessly** (its operative sentences, quoted, with timestamp and author), so the next writer can judge new entries against it. **Give every entry its timestamp and author,** so the seat can find it whole.
- **Cut a file's tail where you can, and keep the read through its marker line.** The marker is the heading that ends the kept range: a line of text, not a number (current-state's `## Appendages since the 2026-11-19 rebuild`; a memory's `## Lucas's Recent Notes`). The start line quotes it, gives its line number at the coverage commit, and the seat reads through that line inclusive. It's the kept range's canary: the seat can see it got far enough. Where a middle section must be cut (a topsheet), the coverage line names the sections.
- **Read the cut files as committed;** name any uncommitted lines you included.

**A refresh is a new document, dated its own day.** For example, the day's first refresh is `Stopgap VP Load 12.10`, a second that day is `Stopgap VP Load 12.10-2`, and a third is `Stopgap VP Load 12.10-3`.

- **Carry the previous brief word for word, then add one new section, headed `## Appended <timestamp from date> by <seat>`,** on only what was added since its coverage commit. Never edit or re-summarize an earlier section. Give the refresh its own new header; the outermost header governs.
- **Read the new part whole:** every line past the previous coverage, to each file's canary, plus `git diff <previous coverage commit> -- <cut files>` (it catches edits inside old entries, which a line count can't see).
- **You may open an older entry whole for its detail any time. But if you had to because the carried brief didn't let you judge whether a new entry matters, don't append: write the next brief from scratch** (§2's first-brief rules), and say why. A writer can't feel its own blind spot, but it knows when it had to go back to the source.
- **After five refreshes, the next is written from scratch regardless.** **From scratch always means §2's first-brief rules:** the writer reads every cut part whole and carries no earlier sections. Most chains should end sooner, at a standup or a consolidation; five is only the cap.
- **Read the finished brief whole with the Read tool before you commit it.** The script proves its form, not that it reads right to a seat holding nothing else.

## 4 · Building and checking the launch

**Until the launch-checker is up, the Launch Captain (the one the day's Log header names) builds or checks the start line. Once the launch-checker is up, the requester (the seat that needs the launch) builds it and the launch-checker checks it.** Any FAIL holds the launch and goes back to the builder; one the builder can't fix goes to the VP.

1. **Run `node _evryn-meta/scripts/stopgap-check.mjs launch <start line> <brief>` from the team workspace's root; it must PASS.** It checks that:
   - the coverage line names a commit;
   - no line of a tail-cut file has been removed or changed since the coverage commit (any edit, the kept range included, ends that file's stopgap);
   - no coverage range ends on its file's canary line;
   - a refresh carries its predecessor word for word;
   - the chain holds at most five refreshes;
   - every cut in the start line names `stopgap-loads.md` and its marker line.
2. **Check by eye:**
   - the go is in place (§1);
   - the header's writer line holds up: a verified load, the right job, "Not read" filled in;
   - the request's job is the job in the brief's header;
   - no refresh section says its writer had to go back to the source to judge relevance yet appended anyway.
3. **After the load:** `loadcheck-strict.mjs` passes, with decoys that FAIL. **Also check each cut file's read spans:** the kept range and the lines past coverage were read, and nothing in the summarized range was. A strict pass can still hide an over-load, and a decoy for a summarized range proves nothing about a partial read: read the printed spans.

## 5 · The loading seat

**The loading seat (the seat being loaded) follows its start line; it never judges whether its load is right.** When loaded under this stopgap load, its start line carries this block, filled in:

```
Cut N, under stopgap-loads.md. <cut file>: read ONLY lines 1–M (through its marker line "<marker>"); do NOT read lines M+1–B. Then read <stopgap brief> whole, then every line of <cut file> from B+1 to its canary, whole (find the canary with grep -n '^Truncation canary'). [Middle cut: also read git diff <coverage commit> -- <file> whole, and every added line inside a cut section.]
You don't hold <the summarized ranges>; the brief carries what your job needs from them. Everything outside your lane you don't know. When something you write or act on turns on the cut parts (the brief's "Left out" line names every topic it dropped), search them by subject or timestamp and read each hit whole first; never answer from the brief alone. Repeat this in your Report #0.
```

**Why search for `^Truncation canary` and not just "FULL FILE LOADED":** current-state and the memories mention "FULL FILE LOADED" inside the lines you mustn't read, so a plain search prints those lines to you.

**One trigger, carried by team `CLAUDE.md` for every seat:** if anyone cuts your cascade without saying it's under `stopgap-loads.md`, stop and ask whoever launched you before you load further.

## 6 · When one stopgap ends (the protocol stays)

- **When a cut file is rebuilt** (current-state by a standup, a memory by a consolidation). §4's check catches it, and the next seat loads that file whole.
- **On Justin's word,** for one seat or all.
- **When a seat on it finds a gap that cost it competence:** it tells its verifier at once, and its successor loads the full cascade and cuts future stopgaps from scratch.

---

## Landing checklist (delete this section once every item is done)

- ☐ Justin signs this protocol. Until then, the VP pitches him each stopgap's writer and that writer's load before anyone loads on it (his rule of 2026-12-09).
- ☐ Move this file to `_evryn-meta/docs/protocols/orchestration/stopgap-loads.md`, byte-identical to the signed draft. Move the script (`tools/stopgap-check.mjs` beside this draft; its `launch` command proven 2026-12-09 on good cases and six bad ones) to `_evryn-meta/scripts/stopgap-check.mjs`.
- ☐ **Team `CLAUDE.md`, Context Discipline, after the Report #0 rules:**
  > **If anyone, your start line included, cuts your startup cascade without saying the cut is made under `stopgap-loads.md`, stop and ask whoever launched you whether it's intended, before you load anything further.** Don't judge the cut yourself; just ask. A cut copied from another seat's start line looks authorized, and nothing errors when it isn't.
- ☐ **The orchestration protocol's top layer, beside the start-line rules:**
  > **A start line cuts a seat's standard load only under `stopgap-loads.md` (this folder), read whole before you build the launch, and it says so on every cut.** First ask whether to cut at all: if current-state or a memory has grown so large that seats keep re-spinning, the real fix is a standup or a consolidation; a stopgap is for when that genuinely isn't practical.
- ☐ **The launch-checker's definition, when it lands** (it loads no team `CLAUDE.md`): the same trigger, plus "Check every launch that cuts a seat's load against `stopgap-loads.md` §4, and bounce it to its builder on any FAIL."
- ☐ **Prove §4 check 3's read-span check before relying on it:** script it (a `spans` command reading the seat's transcript), and prove it on a seat that read only its kept ranges (PASS) and one that read into a summarized range (FAIL). Today it's done by eye, from `loadcheck-strict.mjs`'s printed spans.
- ☐ The existing briefs (the VP's, the Launch Captain's, Admiral Soren's, the rewrite Captain's) adopt this header at their next refresh. **Until each one has, it fails §4's script check, so a launch on it needs Justin's named yes (§1); the VP schedules those refreshes first.** The Launch Captain's brief already holds five refresh sections, so its next one is written from scratch (§2).

---

**Iterate this:** what snagged in using this protocol goes, in exact words naming the level of objective it serves (the company's long-term objectives, this quarter's, or the task in hand), on the inbound shelf of `shared/projects/helm/lucas-topsheet.md`. A gap that cost a seat competence goes to the VP at once.

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
