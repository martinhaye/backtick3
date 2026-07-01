# Backtick v3 Notes

## Roles

**Showrunner** — system-side coordinating authority.

**Taste** — human pressure signal and audience proxy.

**Writer** — generates story text.

**Editor** — critiques, sharpens, and rejects weak writing.

**World** — tracks concrete state, continuity, and physical/logical consistency.

## Topics to Explore / Track

**Mobile-first interaction** — making Backtick feel natural on a phone.

**Taste’s role** — defining how the human intervenes without having to run the system.

**Agent loop design** — Showrunner-led sequencing with required checkpoints before beat acceptance.

**Interrupt mechanics** — how Taste can kibbitz mid-process without derailing the loop.

**World role** — making continuity checking useful without becoming brittle or pedantic.

**Off-the-wall pressure** — injecting unusualness, surprise, and sparkle without necessarily adding a Creative role.

**Client-side architecture** — what can safely live in vanilla HTML/CSS/JS, and what cannot.

**State model** — story text, beat history, agent scratchpad, world state, contract, tone memory, and accepted canon.

**Test suite** — regression tests for behavior, vibe, and agent coordination.

**Cursor-from-phone workflow** — prompting the coding agent in small, verifiable slices.

**Model selection** — deciding whether each role should use the same model or whether different agents benefit from different model voices, strengths, costs, speeds, and safety boundaries.

## Agent Loop

Backtick v3 should use **Showrunner-led sequencing with required checkpoints**.

The Showrunner chooses which agent to call and when, preserving the lively ensemble feel of v1.4. The harness enforces that required kinds of pressure happen before a beat becomes eligible for acceptance.

Agents are optional in timing, mandatory in coverage.

Required gates likely include Editor clearance, World clearance, Spark Check, and Showrunner eligibility. Taste can interrupt at any time.

**Mantra:** freeform orchestration, enforced gates.

## Agent Output

Backtick v3 should use **structured core, voiced margin**.

Structured fields carry the machine-readable decision: pass/fail, issues, target text, complaint, possibilities or suggestions, state changes, or other harness-consumable facts.

A small freeform field gives each agent room for personality, commentary, and theatrical presence without letting them ramble.

**Principle:** voice is allowed, but consequences live in fields.

Example Editor output:

```json
{
  "status": "revise",
  "comments": "The door image is doing that LLM thing where it pretends to be symbolic without earning it.",
  "issues": [
    {
      "type": "lazy_metaphor",
      "target": "the room exhaled",
      "note": "Familiar atmospheric cliché.",
      "suggestion": "Replace with a concrete physical reaction."
    }
  ]
}
```

## Round Zero

Backtick v3 should begin with a playful pre-production phase: a “campaign session zero” before story generation begins.

Taste starts with a story concept. The system may randomize role personas, names, temperaments, model assignments, and production settings. Taste can re-roll, tweak, veto, or lock choices before production starts.

Round Zero should establish:

- story premise
- content lane
- tone
- boundaries / no-go zones
- desired heat level
- arc shape
- role/persona assignments
- startup model selection
- World strictness
- Editor harshness
- off-the-wall pressure level
- what “good” means for this story

**Mantra:** randomize the room, contract the production.

## Round Zero — Strange Ingredients

Round Zero may generate **Strange Ingredients**: odd constraints or motifs that seed the production before writing begins.

Examples: forbidden image, secret weather, tonal contaminant, mythic object, recurring sensory motif, impossible rule, social taboo, object with agency, phrase that must never be said directly.

## Production Contract

The Production Contract is a compact, persistent artifact that becomes the shared source of truth for the run.

It is not a giant story bible. It is the active agreement that all agents reference throughout production.

The contract should include:

- premise
- content lane
- boundaries / no-go zones
- desired heat level
- tone
- arc shape
- role/persona assignments
- startup model selection
- continuity strictness
- editor priorities
- off-the-wall pressure setting
- what “good” means for this story

Every agent sees it. Showrunner enforces it. Taste can amend it.

The contract helps keep Taste involved without making Taste responsible for operating the whole machine.

## Spark Check

Sparkle should be treated as **pressure, not decoration**.

A Spark Check runs after a first viable draft has cleared baseline competence, but before the beat becomes eligible for acceptance.

Flow:

1. Writer drafts.
2. Editor checks competence.
3. World checks continuity if needed.
4. Showrunner performs Spark Check.
5. If spark is insufficient, Showrunner sends one specific spark pressure back to Writer.
6. If spark is sufficient, the beat can proceed toward Taste acceptance.

The Spark Check belongs to Showrunner, not a separate Creative role, but the harness should require Showrunner to answer it explicitly before accept eligibility.

Example:

```json
{
  "spark_status": "needed",
  "comments": "Competent but expected.",
  "spark_pressure": "Make the object impose a cost before the character gets what they want."
}
```

**Mantra:** sparkle is pressure, not decoration.

## Spark Interaction Mechanic

Introduce a voluntary **Spark** button.

Taste can press Spark at any time, pausing the loop. The system proposes a spark generated from curated disruption lists. Taste can accept, reject, or rewrite it.

If accepted, the spark is injected into the beat. If rejected, another can be proposed. If Taste rewrites it, the rewritten version is injected as the spark.

This keeps spark under Taste’s control, ensuring surprise without chaos.

**Principle:** Spark is an optional, curated disruption, chosen or shaped by Taste.

## Phone UI

The phone UI should treat the current beat as the primary object.

**Mantra:** text owns the screen.

Default screen:

- top handle: **History**
- main area: current beat text
- below beat text: compact agent/status chips
- bottom bar: **Comment**, **Spark**, and **Accept**

**History** opens previous accepted beats. It should not compete with the current beat for attention.

**Agent/status chips** show the current production state, such as Editor, World, Spark, or Showrunner status. Tapping a chip opens the Room view, preferably filtered to that agent or pressure source.

**Room view** shows the chronological record of what has happened in the room: agent turns, phase names, structured outputs, notes/comments, prompts, and dreaming phases. Opening Room pauses generation. Closing Room returns to the current beat and resumes.

Each Room entry should summarize the event, such as “Editor: flagged vagueness” or “World dream: updated door state.” Tapping an entry expands details, including exact prompt, raw structured output, comments, and any upsert/delete operations.

**Comment** pauses generation, opens Taste input, and then restarts/resumes the current step with Taste’s comment injected into context.

**Spark** pauses generation and proposes a curated disruption for Taste to accept, reject, or rewrite.

**Accept** is disabled until acceptance criteria are met: Editor clearance, World clearance, Spark Check, and Showrunner eligibility.

The UI should avoid a persistent side rail or large Room button. The Room is contextual and accessed through agent/status chips below the text.

## Interrupt Mechanics

When Taste interrupts, the system rewinds to the most recent Showrunner turn.

The Showrunner reconsiders its orchestration in light of the interruption. This allows a targeted shift in direction without fully redoing all agent steps.

The prior agent work is preserved but reconsidered.

This strikes a balance between control and flow.

## World Role

World should act as **state clerk, not physics cop**.

World maintains a structured key/value store where keys are paths and values are free text.

Examples:

```text
locations.kitchen.door.state = closed
characters.mara.right_hand = holding chipped blue mug
characters.sol.location = upstairs hallway
```

World has two phases:

### Check Phase

Runs before acceptance.

It checks the current beat against established world state. Output should resemble Editor output: max 3 issues, each with target/path, complaint, and possibilities for repair.

World should distinguish:

**Contradiction** — the beat conflicts with established state in a way that matters.

**Transition** — the beat changes state. This is allowed and should not be treated as an error.

**Unknown** — the beat leaves something ambiguous. Track only if useful.

**Irrelevant** — the detail does not matter enough to track or object to.

World cannot block a beat merely because state changes. It can only block when the beat makes a change impossible, unmotivated, or underspecified in a way that matters.

### Dream Phase

Runs after acceptance.

It emits operations that bring the world store up to date based on what happened in the accepted beat.

Operations may include:

```text
upsert
delete
note_uncertain
```

Example dream output:

```json
{
  "ops": [
    {
      "op": "upsert",
      "path": "locations.kitchen.door.state",
      "value": "closed",
      "source": "Mara pushed the kitchen door shut with her hip."
    },
    {
      "op": "upsert",
      "path": "characters.mara.right_hand",
      "value": "holding chipped blue mug",
      "source": "the mug stayed hooked in her right hand"
    }
  ],
  "comments": "Door closed cleanly. Mug hand worth tracking because it affects later action."
}
```

**Mantra:** state changes are not errors.

## Model Selection

For v3.0, use **one model selection at startup**, before Round Zero and before production begins.

The selected model handles all roles for the run: Showrunner, Writer, Editor, World, and any Spark Check behavior.

More complex routing by role, lane, fallback, model personality, or failure mode can come later.

**Principle:** one model first; model routing later.

## Client Architecture and Hosting

For v3.0, Backtick should be a vanilla client-side app:

```text
index.html
styles.css
app.js
tests/
```

Host on **GitHub Pages**.

Use **no build step** and no custom CI for v3.0. Pushing to the repo should make the app runnable through GitHub Pages.

Secrets/API credentials will be kept client-side in browser local storage for the prototype.

The app needs a **Configure** tab where Taste can:

- enter API credentials
- choose the startup model
- validate that credentials work
- see current credential/model status
- clear stored credentials

No secrets should be committed to the repo.

**Principle:** GitHub Pages first, no build step, no secrets in repo.

## Prototype Scope and Compatibility Rules

Backtick v3 is a personal instrument for one user: Taste.

It is not intended for production or multi-user release. Client-side credential storage is acceptable under this scope.

If that scope changes in the future, Backtick should undergo a security review and likely refactor before broader use.

Backtick v3 does **not** promise backward compatibility.

Previous sessions stored in browser local storage are not guaranteed to work with the current version. The app may discard, migrate, or fail to load old session data as needed during development.

**Principle:** personal instrument first; compatibility later if needed.

## State Model

Persist the essential session state as serialized JSON in browser local storage.

The session should store:

- accepted story beats
- current beat in progress
- Production Contract
- World state key/value store
- agent outputs for the current beat
- Taste comments and sparks for the current beat
- Room log entries
- configuration status

There is no such thing as a previous rejected beat. If a beat is not accepted, it remains part of the current beat-in-progress history or is abandoned when Taste quits. Only accepted beats become previous beats.

## Showrunner Dream Phase

After a beat is accepted, the Showrunner has a **dreaming phase**.

In this phase, Showrunner may upsert or delete items in the Production Contract.

This allows the contract to evolve with the story. Only the Showrunner performs contract updates to maintain coherence.

Dreaming phase activity should be recorded in Room view, including what contract items were upserted or deleted.

## Test Suite

Fast tests should replace LLM calls with scripted fake agent outputs.

A test is a frozen moment:

**Given** the current story state, loop state, pending beat, and gate status.  
**When** an agent returns a specific structured response.  
**Then** the harness should route correctly, update state correctly, preserve/display the right information, and enable or disable actions appropriately.

Example: if Editor returns `status: "revise"`, Backtick should mark the Editor gate as failed, store the issue/comment, route back toward Writer, and keep Accept disabled.

**Mantra:** fake the minds, test the machine.

### First Test

Start with a minimal test:

- Writer provides a draft beat.
- Fake Editor returns a structured `revise` response.
- Harness routes back toward Writer.
- Accept remains disabled.
- Editor comments/issues are stored and visible.

This verifies the basic loop, gating, and feedback integration.

## Alpha vs. Beta Features

### Alpha — Minimal Viable Instrument

- Single agent loop: Showrunner, Writer, Editor
- Minimal production contract: premise and basic boundaries
- One beat at a time
- No evolving contract yet
- One test: verify loop flow, such as Editor requests revision and Writer revises
- Simple phone UI: current beat text, Comment / Spark / Accept buttons, tap agent for Room view

### Beta — Expanded Capabilities

- Add World agent: state check and dream updates
- Add Spark checks and Showrunner dreaming phase: contract evolution
- Multiple tests: edge cases, spark acceptance, world consistency
- Evolving contract after beats
- Full phone UI: history, agent drill-down, Round Zero config

**Approach:** build alpha slice first, then increment toward beta features.

## Cursor-from-Phone Workflow

Start with a GitHub repo and point Cursor at it.

Feed Cursor the cleaned-up Backtick v3 notes as the working specification.

Have it build a minimal working slice first, including the first test, and only then expand.

Prefer a minimal working version of the full structure over a tiny toy app that does not scale to the real design.

Small, verifiable steps are preferable:

1. create static app skeleton
2. add state model
3. add fake-agent test harness
4. implement minimal Showrunner / Writer / Editor loop
5. implement main phone UI
6. add Room view
7. add Comment / Spark / Accept behavior
8. expand toward beta features

## Writer Context and Output

### Writer Input Context

- Story so far: all accepted beats, no rejected drafts
- Current Production Contract: tone, arc, boundaries, style guidance
- Immediate agent context: Editor’s last feedback if relevant, spark pressure if applicable
- World state if the beat depends on continuity
- Optional Showrunner instruction: extra guidance, focus, override, or constraint for this turn

Past Editor feedback should not be included raw as a long backlog. If past mistakes should influence future writing, Editor or Showrunner should distill them into the Production Contract.

### Writer Output

- Draft beat: clear, concise story text
- Optional comments: brief notes on tone or intent, separate from the story text

The Writer proposes the next beat and contextual comments.

## Editor Context and Output

### Editor Input Context

- The current Writer draft proposal
- The past few accepted beats for context, such as the last 2–3
- Relevant Production Contract elements, including tone and style guidance
- World state if continuity impacts judgment
- Optional Showrunner instruction: extra guidance, focus, override, or constraint for this turn

The Editor should have a style guide to refer to. Conceptually this belongs in the Production Contract, but it should be explicitly included in the Editor prompt so the Editor enforces it consistently.

The Editor does not need the full draft history of the current beat. Each draft should stand on its own merits.

### Editor Output

- Status: `pass` or `revise`
- Issues: structured list, capped
  - Target: specific text or section
  - Complaint: what is wrong, such as repetition, unclear image, lazy metaphor, LLM trope, or weak rhythm
  - Suggestion or possibilities: how the issue might be resolved, while leaving writerly execution to Writer
- Notes: optional freeform comments, not part of issues

No severity field for v3.0 unless the harness has a concrete use for it.

The Editor’s structured output is actionable and concise.

## World Context and Output

### World Input Context

- The current beat draft: proposed text
- The existing world state as a structured snapshot
- The past accepted beat, optional, for immediate continuity
- Optional Showrunner instruction: focus, override, or specific question

For short stories, the entire world state can probably fit directly into context. No tool-query interface is needed for v3.0.

### World Check Output

- Status: `pass` or `revise`
- Issues, if `revise`:
  - Target: conflicting text or state path
  - Complaint: describe the contradiction
  - Possibilities: general suggestions for resolution, leaving the actual fix to Writer

### World Dream Output

After acceptance:

- Ops: list of operations, such as `upsert`, `delete`, or `note_uncertain`
- Path: key path in world state
- Value: for upserts
- Source: text or beat that caused the update
- Comments: optional notes

World checks consistency and updates state post-acceptance.

## Taste Context and Output

### Taste Input Context

- The UI: current draft, agent feedback, spark suggestions when relevant
- No additional hidden context

### Taste Output to Showrunner

- **Accept**: confirm current beat when eligible
- **Comment**: inject pressure or feedback
- **Spark**: request surprise or rewrite the surprise

Taste’s interactions are logged. Showrunner receives and acts on them.

Taste feedback goes to Showrunner. Showrunner translates Taste pressure into orchestration decisions.

## Showrunner Input

The Showrunner receives the full state of the current beat.

Input includes:

- Production Contract: style guide, arc, boundaries, current run agreement
- Current Draft: Writer’s proposed or revised beat
- All Current Agent Outputs: Editor, World, Spark checks, and other current-beat outputs
- Full Taste Input: any comments, sparks, or multiple interventions for this beat
- Recent Context: last accepted beat or structural state

Showrunner needs the state of the whole beat, not just the most recent agent output.

## Showrunner Output

The Showrunner’s output is orchestration.

It specifies:

- which agent will be called next: Writer, Editor, World, or Taste/acceptance eligibility
- optional instruction or guidance for that agent’s next turn

The Showrunner may steer, clarify, override, or focus an agent through this optional instruction.

