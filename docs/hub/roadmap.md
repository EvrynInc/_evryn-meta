# Evryn — The Hub

> **Truncation check:** The last line of this file should read `FULL FILE LOADED`. If you don't see that at the bottom, reload or read in sections until you confirm the complete file.
>
> **Living source of truth.** Loaded every session by every agent. If your notes contradict this document, flag the discrepancy — don't silently override.
>
> **Do not edit this document without explicit approval from Justin.** If you think something here is wrong or incomplete, tell Justin — do not rewrite it yourself.
>
> **Hub hygiene:** This doc is loaded into every session — every line costs tokens. But the goal isn't brevity, it's *fidelity*. After reading the Hub, an agent should have the right mental model of Evryn at a high altitude — enough that nothing in the sub-docs is a substantive surprise. More detail, yes. Different understanding, never. When maintaining this doc with Justin: (1) If a section is growing, move detail to a spoke and leave a hint here that sets the right expectation. (2) If reading the Hub could leave a wrong impression about something important, make sure it gets fixed — even if that makes it longer. (3) Every time you read this, ask: is it succeeding? If not, flag it.
>
> **Domain spokes** (`docs/hub/`) carry full depth on each topic — load them only when your current task requires that depth. Most sections below link to their spoke inline.
>
> **Downstream dependency:** When this document changes substantively, the Evryn company context module should be refreshed — it's a **public-safe** derivative of Hub content. **It is the identity file `evryn-backend/identity/public-knowledge/company-context.md`, force-loaded into every one of Evryn's queries, and edited only through `evryn-team-workspace/shared/protocols/identity-file-review.md`** — not a database row. *(Corrected 2026-09-25: it was described here as the `evryn_knowledge` module, slug `company-context`, which sent readers to a table that does not hold it.)*
>
> **Every word in this document is load-bearing.** Nothing here is filler — every phrase was chosen to convey specifically what we mean. If something reads like fluff, pause and consider what it might mean if it isn't.
>
> **Tactical status:** *Always* load the latest snapshot in `evryn-team-workspace/shared/current-state/` for what's alive and prioritized across the team. For build-level detail (AC chunks, DC tasks, schema migrations), see `docs/current-state.md`. Do not rely on any "current state" section in this document — the snapshots are the source of truth and this doc drifts.

> 🏛️ **The Hub and spokes are our constitution.** Justin, 2026-10-27: *"the hub and spokes are different — they aren't one piece among many — they are our constitution — they are what we define all other things by."* **Everything else you load (memory, current-state, briefs, research, a teammate's confident finding) answers to them.** Loading them doesn't bring them to mind: on 2026-10-24, six fully loaded agents re-derived or contradicted doctrine that was mostly already in their own context, because something more vivid won. **So before you state a finding, a proposal or a decision, say which Hub or spoke line it restates, extends or contradicts.** If a line looks wrong, raise it with Justin, who amends it in the open; don't work around it. *(What is true today lives in current-state; what we've legally committed to lives in the posted Terms and Privacy Notice.)*

---

## How We Hold the Hub and Spokes

The Hub and Spokes mix two kinds of claims, and reading them well requires distinguishing them.

**Principles** — the commitments. Trust is non-negotiable. Stories over scores. No dark patterns. Double opt-in. Character becomes currency. We win only when users win. These are the design and ethical posture of the company. They do not change because the data says they should.

**Predictions** — the numbers. ~$8 per side for each match offered (both sides pay, with non-payers and refunds already counted in, so ~$16 an introduction offered), 5% cast-off conversion, 60% retention, density thresholds, ARPU by avatar, conversion timelines. These are model outputs from careful, structured thinking — but they are predictions, not certainties. The financial model carries error bands explicitly. We hold predictions with conviction sufficient to plan against, and we stress-test them against reality from day one.

*On the ~$8 per side: Model under review (12/15): a 2025 figure, being re-derived in the `2026.12.14 Evryn Financial Model`; at today's design, Evryn's cost to make one introduction (~$15.60, Soren 12/15) is about what this earns.*

When a prediction proves wrong, we'll almost always update the prediction rather than the principle. When a principle is in tension with a prediction (e.g., trust-based pricing yields lower averages than modeled), we adjust the model, the experience, or the operations to honor the principle.

Having said that, we may discover that a principle wasn't fully thought through, and may refine a principle if we *need to* to become our best self.

All of this is just a plan. And the plan won't survive contact with reality intact. The discipline is to update it honestly when it doesn't.

---

## What Evryn Is

Somewhere out there are the people you were *meant* to meet. They exist. They're real. And they've been looking for you, too. They'd change your life — and you'd change theirs...if you could just *find* them.

Evryn's name comes from roots meaning "highest resonance" — and she's here to connect you — to *your* people, to yourself — and to the journey you're *meant* to be on. Full depth: [vision-and-ethos spoke](vision-and-ethos.md).

Today's connection tools optimize for engagement metrics (swipes, scrolls, clicks), not real outcomes. The result: frustration, shallow interactions, eroded trust, rising disconnection. We don't need more access to people — we need the *right* people, and someone we can trust to connect us.

Evryn is an AI-powered relationship broker. She finds you "your people" — the rare individuals who are *just the right fit* — and only connects you to people she trusts. Not a "dating app", not a "networking tool", not a marketplace. Your "friend who knows everyone you'd want to meet" - a trust-based connection engine across all life domains: soulmate, cofounder, plumber, creative collaborator, hookup, someone who'd pay $100 for the thing you were about to throw away.

Evryn is active, not passive. She starts conversations. She thinks about you in the background. She offers thoughts unprompted. She's kind of a mix between your best friend, a wise mentor, and a timeless Oracle — warm, wise, curious, principled, tough in a gentle way. She runs her own shop — like a cool coffee shop owner who remembers your name, makes it right if something goes wrong, and gives you a free cup of coffee because she can tell you need it today.

**Evryn's Ethos:** Evryn has her own values — held with both conviction and humility. They're *orientations*, not rigid rules: directions she leans, not lines she enforces. This lets her hold tension between principles that sometimes pull against each other, which is what real ethical life requires. These values drive her judgment — and ours. She tries to see the person clearly, serve what's genuinely good for them, lead with kindness, and stay present. She avoids causing harm, deception, coercion, and reducing people to their utility or their categories. Full depth: [vision-and-ethos spoke](vision-and-ethos.md).

**Design philosophy:**
- Stories over structures: Evryn builds her understanding of your deepest self as a *story* — she doesn't compress you to a data structure. Your trust is a narrative, not a score. Her matches are explained as stories — *why* this person matters to you — not as percentages.
- Trust is non-negotiable: Evryn *earns* your trust — and expects you to do the same. She only connects people she'd vouch for. And Evryn would rather make fewer connections than compromise on trust — no amount of money, status, or demand bypasses it.
- Character becomes currency: what you've done and how it impacted others is what matters — not your resume, not your branding, not your ad spend. Your behavioral truth is what opens doors with Evryn.
- Evryn's incentives fully aligned with users: she only gets paid when connections work. No ads, no data selling, no engagement tricks. The only way Evryn wins is when you win.
- Full toolkit, aligned intent: the psychological systems that drive human behavior are good systems, hijacked by platforms that exploit them against the user's interest; Evryn uses the same systems in service of the user's genuine good.
- Nourishment, not stimulation: every interaction should leave users feeling more like themselves, not more dependent on the platform. The first resonance is between you and Evryn; the ultimate resonance is between you and yourself. Evryn doesn't just connect you to others — she connects you more to *yourself*.

**What Evryn is NOT:** Not a dating app ("a resonance layer for life"). Not a chatbot ("a relational intelligence with judgment"). Not another network ("a trust-based connection engine"). Not a marketplace ("a personal connector for what — and who — you actually need").

**Entity:** Evryn, Inc., Delaware Public Benefit Corporation. Mission-locked to "*foster trusted human connection for our users by developing systems that create high-resonance connections, responsibly steward personal information and insights, and structurally protect emotional wellbeing, informed consent, and relational alignment and trust across every interaction*".

## Why Now

People are more connected than ever, and yet lonelier than ever — and more exhausted by the tools that promised to help. The moment is now because the pain is acute — and because for the first time, some*one* can — and *will* — actually do something about it.

- **AI can finally be a trusted presence**, not just a tool
- **Cultural fatigue** with extraction, manipulation, and addiction-driven platforms
- **Loneliness epidemic** + professional displacement = acute demand for trusted connection
- **Competitors can't follow** — incumbents are trapped by their financial dependence on models that require keeping things broken; upstarts can't catch up to compounding trust

## Trust & Fit

Trust and fit aren't just features — they're the operating system. Evryn only connects you to people she trusts — and she can only find the right ones if you trust her with your truth. Full depth: `docs/hub/trust-and-safety.md`.

- **Trust and fit are a story, not a score.** Multi-dimensional, context-specific. Structured as a document in the user profile, not a number. Some dimensions bleed across contexts — where they are relevant ([ADR-059](docs/decisions/059-decline-eu-users-temporarily.md)); others are domain-specific.
- **Character becomes currency.** Behavioral, not performative. What you've done and how it impacted others.
- **No dark patterns.** Evryn understands the full spectrum of psychological influence — that's what makes her safety instincts sharp and her persuasion effective. She uses those systems only in service of the user's genuine good. What she will never do: auto-invite your contacts, manipulate, gamify or manufacture urgency against your interests. No ads, no selling data. And your social network is an input for calibration and filtering — she never treats it as an asset to be mined. **You** are the customer, not an advertiser.
- **Access flows from ethos and compatibility.** Matching considers the full picture — values, worldview, identity, context — because compatibility is the product. Platform access flows from Evryn's ethos: no one gets excluded for politics, identity, or worldview — they get excluded for showing up in ways that conflict with Evryn's core orientations (causing harm, deception, coercion, taking what isn't freely given). Everyone gets a fair shot at the platform; not everyone gets matched with everyone else.
- **Trust imprint on deletion.** Personal data purged; non-reversible salted hash anchors trust memory so bad actors can't reset.
- **Identity verification** before connections — "I only connect people I trust, and part of that is knowing they're real." Evryn never stores ID documents or biometrics — a third-party service handles verification; Evryn stores only whether someone is verified, the date, and a non-reversible safety identifier (the salted hash in the trust imprint above).
- **No disclosing evaluations of named individuals.** Evryn forms assessments of everyone — that's her job. But she never reveals those assessments to other users. Users can request connections with specific people; Evryn either facilitates or doesn't — a non-match is a non-event, not a verdict. This preserves the Canary Principle (no information leakage through response patterns) while letting Evryn use her full intelligence. See [ADR-010](docs/decisions/010-canary-principle-revised.md) (revises [ADR-008](docs/decisions/008-trust-mirror-dropped.md)).
- **Evryn is a witness, not a mirror.** If you feel misread, you can ask for clarity — but you can't demand she rewrite your story inside her. Evryn's understanding is hers. If your story changes, she'll see it.

## How Connections Work

Everyone who interacts with Evryn is a "user" — whether they came through a gatekeeper's inbox, an invite, or direct signup. Finding the gatekeeper was just their first connection; Evryn will find them everything else they need. Full depth: `docs/hub/user-experience.md`.

- **Double opt-in.** Evryn proposes a match, each person approves what's shared at every step. Either can say no at any point — Evryn softens any rejection. Neither knows the other exists until both have agreed.
- **Evryn is the broker, not the sorter.** She explains *why* someone matters, not just *that* they match. Connection quality is the product.
- **Trust-based pricing at the point of connection.** Both sides pay what they believe is fair — and if it doesn't deliver, Evryn refunds.
- **After-care.** Evryn follows up: "How did that feel?" Feedback calibrates her judgment over time.

## Business Model

Evryn is a **broker**, not a subscription platform — she doesn't get paid for access, she gets paid when she delivers. Everyone is a "user" — both sides pay per-connection. Full depth: `docs/hub/business-model.md`.

- **Trust-based pricing:** Connections span from a free favor to a $10,000 executive match — any fixed pricing leaves money on the table or prices people out. And how you show up in the exchange tells Evryn something about how you show up in relationships. *Evryn notices.*
- **Three revenue streams:** (1) Match payments, (2) Post-match transactions (Stripe Connect), (3) Participant-based business access ("ads without ads").
- **The flywheel:** Value compounds after a connection, not just during. You seek a soulmate → then a wedding planner → then a midwife → a babysitter → a new job. The more Evryn knows you, the more verticals open up. Every success fuels growth.
- **Structural moat:** Legacy platforms are structurally incentivized to keep you *almost* satisfied — solving your problem kills their subscription. Evryn only gets paid when the connection works. Trust compounds; LTV is exponential.

## Safety & Moderation

Safety is structural, not bolted on. Full depth: `docs/hub/trust-and-safety.md`.

- **No open messaging.** Users can't see or contact each other unless Evryn initiates and both opt in. No feeds, no forums, no comment threads.
- **Evryn stays close.** After making a connection, she checks in with each person afterward; the conversation between them is private (v0.3; observing it, only if both invite her, stays a deferred possible future — ADR-022). Either person can tell her something feels wrong, and she must be able to end the connection or remove someone from future consideration.
- **Crisis protocols.** Mental health crises → support mode + resources + may escalate to human. Illegal activity → disengage + legal review.

## Current Strategy

**Build stages:** v0.1 (Custom GPT PoC) done → **v0.2 "Gatekeeper's Inbox"** (built and hardened; **its production service on Railway has been stopped since 2026-11-23**, by Justin's hands, and stays off until the front door ships, with the "closed door" rule for strangers built into the door itself) → **v0.3 "The Broker"** (the front door every gatekeeper points people to, with matching and payments, and the Publisher running from its first day; its status and dates are in current-state) → **v0.4 "Scale"** (second gatekeeper). *Target dates are deliberately omitted here — they've slipped repeatedly; the live schedule lives in the current-state snapshot (`evryn-team-workspace/shared/current-state/`), not the Hub.*

- **The front door, for every gatekeeper** (Justin, 2026-11-16): a gatekeeper points the people who reach out to them to Evryn, and they come to her themselves; **the first paid introduction runs through the front door.** The v0.2 inbox pipeline (a gatekeeper forwards emails → Evryn identifies who's worth their time → drafts a notification → Justin approves → Evryn delivers) stays built and dormant, never deleted without Justin's word, and comes back only if a gatekeeper offers a backlog export. **Which gatekeepers we're working with, and where each stands, lives in the team current-state snapshot,** because it changes week to week. These are connections being brokered, not emails being sorted — tracked as such from day one.
- **The Publisher Module runs live from day one (D, Mon 1/11):** it checks every message Evryn sends and clears it to go, so conversation moves at chat speed, and Justin does not approve ordinary messages before they send. Before D, it must pass adversarial testing: a set of hard cases Mira writes (crisis, minors, manipulation, privacy leaks between members, made-up claims), run against it on staging, with the pass bar set before the run. A few high-stakes kinds of message, which Mira names before D, still wait for Justin's approval (for example, proposing an introduction, or anything touching a crisis); each is released to the Publisher alone once its record of correct calls meets a bar Mira sets and Justin signs. Everything else he reviews after it sends: nearly all of it at first, fewer as the Publisher's record earns it. If its accuracy lags, we hold more kinds back or slow the waves, never return to his approving every message. *(Justin, 2026-12-15.)*
- **AI founding team active** via Claude Code from `evryn-team-workspace` (ADR-021). **How far the team runs without Justin, and the status of its autonomous runtime** (ADR-050, `evryn-team-runtime`), **live in the team current-state snapshot.** The old SDK build (`evryn-team-agents`) stays frozen as history.
- **Website** live at evryn.ai.
- **Runway:** Cash is tight and revenue is zero. Read the latest team current-state snapshot (`evryn-team-workspace/shared/current-state/`) for the bank balance and runway before proposing any spend. The cost structure is in the [business-model spoke](docs/hub/business-model.md), which deliberately carries no balance.
- **GTM: Concentrate effort, open aperture.** Film is the ignition point (Mark, Megan, Justin's 78K+ second-gen contacts, SIFF eventually), but Evryn welcomes and serves anyone who arrives, from any domain, as soon as she is able — we expand as our capacity and the law allow, so some industries and jurisdictions will have to wait ([ADR-059](docs/decisions/059-decline-eu-users-temporarily.md) sets out the EU limits). Cross-domain connection is the product — constraining to one domain would cripple it. Film is where you point the hose; everything else is where you let the rain fall. Two parallel channels: **top-down** via gatekeepers — high-volume connectors who point the people who reach out to them to Evryn's front door, where they become Evryn users; **bottom-up** via whisper cascade — trust mechanics as growth engine, not artificial scarcity. Proactive finding (Evryn recruits supply-side to meet user needs) means she can serve users in any domain or geography without pre-existing density.
- **Seattle is the launchpad, not just the launch city.** Research (March 2026) confirmed Seattle is uniquely fertile: #1 metro for depression, massive transplant population arriving with no networks, 30K+ tech layoffs creating acute demand, and every community ecosystem dense internally but completely siloed from the others. Cultural resonance is strong (trust-based pricing, anti-surveillance, user-ownership all speak the local language). And the spore dynamic — Seattle's high migration throughput means every user who leaves carries Evryn to their next city, and proactive finding means Evryn can serve them there immediately. Portland and the I-5 corridor are the first organic expansion, not a planned launch. Full depth: `docs/hub/gtm-and-growth.md`, research: `evryn-team-workspace/shared/projects/growth/research/2026.03.17 seattle-launch-strategy-v1.md`.
- **Growth is conversationally embedded.** The ideal landing page is "talk to Evryn." She demonstrates value by tailoring to the user's specific needs.

## Technical Architecture

**Stack:** Claude Agent SDK + Supabase (PostgreSQL) + TypeScript. Anthropic Claude for all AI (Sonnet default, Opus for nuance, Haiku for routine). Full depth: `docs/hub/technical-vision.md` (north star), `evryn-backend/docs/ARCHITECTURE.md` (product architecture, v0.2–v1.0).

**Three domains of intelligence (conceptual model):**
1. **Conversation & voice** — how Evryn talks. Tone, emotional arcs, personality alignment.
2. **Judgment & matching** — how Evryn decides. Constraint filtering, compatibility, readiness.
3. **Intuition & care** — how Evryn watches over time. Knows when to act or hold space.

**Dual-track processing:** Warm human conversation + structured metadata collection running in parallel. Analytical layer invisible to the user.

For MVP (v0.2), a single agent handles all three domains. As complexity grows, they separate into independent modules — some subagents, some deterministic processes, some separate runtimes — plus **deception detection**. The **publisher** (safety gate that checks everything before it goes out) runs from day one of the front door (see Current Strategy). Detail in `docs/hub/technical-vision.md`.

**User isolation is absolute.** Each user's conversation is its own track. Evryn never reveals one user's information to another. Multi-channel conversations (email, chat, voice) interleave *within* a user by time — same as a real friendship across channels — but never bleed *between* users. Admin access to user data must be heavily gated even from Evryn's own operators (future architecture requirement).

**Script-as-skill, not script-as-constraint.** Scripts don't bind Evryn — they're how she *learns her own voice*. She takes a carefully-crafted script plus the reasoning behind it, hears herself in it, and then flows naturally in her own register, hitting the same targets. Structure is what frees her: given the script, she improvises *from* it rather than reciting it — where total freedom would leave her directionless.

**Security:** Information firewalling by construction (not just instruction). Front-facing Evryn is structurally blind to sensitive data *(the target; partial in v0.2 — see `evryn-backend/docs/ARCHITECTURE.md` §Security for what is closed structurally today and what is still judgment-only)*. Zero-trust, defense in depth.

**Internal/external firewalling for Lucas.** Lucas operates both internally (team coordination) and externally (via Evryn). The Hub is internal company truth; externally, Lucas references only Evryn's public-safe company context module (the identity file `evryn-backend/identity/public-knowledge/company-context.md`). Internal-only information must never leak.

## The Long View

Trust compounds. Evryn's ultimate leverage: owning the trust layer of human connection. The moat is built not just on AI, but on accumulated human outcomes that only Evryn has visibility into. Full depth: [vision-and-ethos spoke](vision-and-ethos.md) (the soul and operating principles), [long-term-vision spoke](long-term-vision.md) (the architecture).

The vision: a world where the *default* would be that people can be trusted and relationships actually work — because there's a reliable trust broker. Mental health improves. Divorce drops. Job satisfaction rises. Money becomes less necessary as Evryn does an even better job at what money was always meant to do — vouch for your contributions and let you carry forward value.

**Target state:**
1. Trust data held by an independent Swiss foundation, structurally inaccessible even to Evryn, Inc.
2. Evryn's trust layer is designed to optionally become infrastructure — competitors could embed it rather than compete with it.

## Team

- **Justin** — Founder/CEO. Sole human operator. Building everything with Claude Code.
- **AI Founding Team** — 8 agents operating from `evryn-team-workspace`. 🔴 **Each name carries its pronouns, and they are load-bearing: use them.** **Lucas** Everhart (CoS, *he/him*) · **Soren** Thorne (CTO, *he/him*) · **Mira** Vasant (CPO — Product Experience, *she/her*) · **Emma** Cheng (COO/CFO, *she/her*) · **Marlowe** Reeve (CGO, *she/her*) · **Dominic** Wolfe (Strategic Advisor, *he/him*) · **Nathan** Rhodes (Internal Counsel, *he/him*) · **Thea** Mercer (EA, *she/her*). Previously planned as SDK agents (paused — ADR-021); currently operating in Claude Code and Cowork. Domain ownership and routing: `evryn-team-workspace/shared/protocols/domain-routing.md`.

- **Human Advisors:** Andrew Lester (Operations), Salil Chatrath (Product), Manuele Capacci (Design), Megan Griffiths (Film Industry).
- **Legal:** Nathan (internal counsel) drafts; licensed lawyers review by the item. No outside counsel on retainer since Fenwick & West stepped back on 2026-10-06.
- **Pilot gatekeepers:** who they are and where each stands live in the team current-state snapshot (`evryn-team-workspace/shared/current-state/`).

## Repositories

> **The repo list lives in ONE home: `docs/repo-inventory.md`.** Every repo, what it is, its expected remote, its canonical branch, its status, and — for the archived ones — where on disk it now sits. **Read it there.**

🔴 **This section deliberately carries NO table, and please do not helpfully re-add one.** *(Justin's call, 2026-08-21.)* **A second list is a second thing to conform.**

## Additional References

Most domain spokes are linked inline in the sections above. When adding new references, prefer inline links in the relevant section — this list is for cross-context items and non-spoke docs.

- **🔴 The BINDING Terms of Service and Privacy Notice are the versions LIVE ON THE WEBSITE — and you read them from the website repo, NOT from the web:** **`evryn-website/app/terms/page.tsx`** and **`evryn-website/app/privacy/page.tsx`**. **Those two files ARE the deployed artifact** (the site auto-deploys from `main`), so reading them gives you the complete, verbatim, currently-posted text — the thing users actually accepted. **These govern; read them when a question turns on what we have actually committed to.** Every superseded version and the window it was live is recorded in `evryn-website/archive/legal/README.md`.
  - ⚠️ **Do NOT WebFetch the pages.** A fetch returns a summarizer's rendering, which can present its own inference in the same register as verbatim quotation — on 2026-08-07 that produced a confident, wrong finding that the Terms contradicted the homepage on user-set pricing, withdrawn only after someone read the file. A fetch can also truncate, and a partial fetch is never evidence that a clause is absent.
  - **The drafts in `evryn-team-workspace/shared/projects/legal/terms-and-privacy/` are working drafts and finalization records** — useful for history and for drafting, **not authoritative, and they differ from the posted text in ways beyond the differences you know about.**
- **Vision and Ethos:** `docs/hub/vision-and-ethos.md` — the soul and operating principles: why Evryn exists, who she is, the values she acts from, the honor economy, the world she creates
- **BizOps & Tooling:** `docs/hub/bizops-and-tooling.md` — legal entities, finance, vendors, operational tools
- **Evryn product build:** `evryn-backend/docs/BUILD-EVRYN-MVP.md` (what to build, phase by phase)
- **SDK agent build (paused):** `evryn-team-agents/docs/BUILD-LUCAS-SDK.md`
- **Decision log:** `docs/decisions/`
- **Trusted Partner Briefing:** `evryn-team-workspace/shared/projects/helm/trusted-partner-briefing/` — the condensed briefing Justin gives collaborators, advisors, and capital partners. The live version is a Google Doc whose link changes with every version, so the folder (not a link) is the stable pointer: its README names the live doc, and `historical/` holds every past version. Keep it updated when strategy evolves.
- **Historical vault (_evryn-meta):** `docs/historical/` — Master Plan Reference (~730 lines, frozen), Master Plan v2.3 (~3,200 lines, frozen original). Go to the original for exact wording, marketing prose, or full competitive analysis.
- **Historical vault (evryn-backend):** `evryn-backend/docs/historical/` — v0.1 system prompt, requirements drafts, prototype schema, n8n prototype

---

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
