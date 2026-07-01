# Backtick v3 — Technical Design

Status: draft for iteration. Companion to `backtick_v3_notes.md` (the product/behavior
spec). Where this document and the notes disagree, the notes win on *behavior*; this
document owns *how it is built*. Anything marked **[ASSUMPTION]** is a decision made to
keep moving and is expected to be revisited.

---

## 1. Goals and non-goals

**Goal of the instrument:** a single-user, phone-first tool that is *fun to play* while
co-writing a story with an ensemble of LLM agents. Success is an enjoyable, non-obtrusive
instrument — not a finished "good story."

**Goals of v3.0 (technical):**

- Vanilla client-side app: `index.html` + CSS + ES modules, no build step.
- Deploys cleanly to GitHub Pages by pushing to the repo (relative paths only).
- Lightweight reactive layer, vendored, with **no recursive dependencies**.
- LLM access via **OpenRouter**, credentials in browser local storage.
- A "machine" (loop/gates/state) that is testable **headless** with faked agents.
- Alpha slice first (Showrunner / Writer / Editor), then increment toward beta.

**Non-goals for v3.0:**

- No backend, no CI, no build tooling, no bundler.
- No multi-user, no server-side secrets, no backward compatibility of saved sessions.
- No streaming, no model routing by role, no story-ending flow, no export artifact.
- No context summarization (full accepted-beat history is sent as-is).

---

## 2. Constraints that shape the architecture

| Constraint | Consequence |
|---|---|
| No build step | Ship native ES modules; import via `<script type="module">` + an import map for bare specifiers. |
| No recursive deps | Reactive layer = **Preact + htm**, both zero-dependency, **vendored** into `/vendor` (not from a CDN). |
| GitHub Pages, clean deploy | All paths relative; app works from a project subpath (`user.github.io/<repo>/`). No absolute `/` paths. |
| Headless testability | The **core** must have zero browser globals; `localStorage`, `fetch`, clock, and RNG are injected. Same test files run under Node and in a browser. |
| Personal instrument | API key lives in `localStorage`; acceptable per scope. Not committed. |

---

## 3. High-level architecture

Two layers with a hard boundary:

```text
+---------------------------------------------------------------+
|  UI layer  (browser-only; Preact + htm)                       |
|  - renders state, dispatches intents                          |
|  - screens: Beat, Room, Configure                             |
+------------------------------ ^ ------------------------------+
                 dispatch(intent)|  | subscribe(state)
                                 v  |
+---------------------------------------------------------------+
|  Core "machine"  (pure ESM, no DOM / no window)               |
|  store  ->  orchestrator (loop + gates)  ->  agent runner     |
|                    ^                              |            |
|                    |                    provider adapter (fn) |
|              world + contract ops               |            |
+------------------------------ ^ ------------------------------+
                                | injected ports
                 +--------------+--------------+
                 | storage | httpFetch | clock | rng |
                 +-----------------------------------+
```

The core never imports Preact and never touches `window`, `document`, `localStorage`, or
`fetch` directly. It receives those as **ports** (plain functions) at construction time.
This is what makes it runnable under Node for tests.

---

## 4. Repository / file layout

```text
index.html                 # app shell; import map; mounts UI
styles.css                 # single stylesheet (mobile-first)
app.js                     # composition root: wires ports -> core -> UI, mounts

vendor/                    # vendored, zero-dependency libs (committed)
  preact.module.js
  hooks.module.js
  htm.module.js

src/
  core/
    store.js               # state container: getState, dispatch, subscribe
    reducer.js             # pure state transitions (intent -> new state)
    orchestrator.js        # the loop: decides next phase, runs agents, applies gates
    gates.js               # gate evaluation (Editor/World/Spark/Showrunner eligibility)
    agents.js              # builds per-role requests; parses/validates responses
    world.js               # world-state key/value store + dream ops apply/rollback
    contract.js            # production contract + showrunner dream ops (beta)
    schemas.js             # JSON schemas for each agent's structured output
    provider/
      openrouter.js        # OpenRouter adapter: chat(), listModels(), validateKey()
      types.js             # provider port interface (doc/JSDoc)
    ports.js               # default browser ports (localStorage, fetch, Date, crypto)
    ids.js, log.js         # small helpers (id gen, Room log entries)
  ui/
    App.js                 # top-level screen switch + global state subscription
    BeatScreen.js          # current beat, status chips, bottom bar, word count
    RoomScreen.js          # chronological room log; token/cost summary
    ConfigureScreen.js     # credentials, model pick, validate, status, clear
    components/            # Chip, Button, BottomBar, LogEntry, Modal, etc.

data/                      # authored, user-tweakable content (no build step; plain ESM/JSON)
  models.js                # the 3 startup model slugs + labels (EDIT THESE)
  prompts/
    showrunner.js
    writer.js
    editor.js
    world.js               # (beta)
    spark.js               # (beta)
  style-guide.js           # editor style guide text (referenced in Editor prompt)
  sparks.js                # curated disruption lists (beta)
  ingredients.js           # Round Zero "Strange Ingredients" pool (beta)
  personas.js              # persona/name/temperament pools for Round Zero (beta)

tests/
  harness.js               # tiny zero-dep test runner (describe/it/expect), runs in node+browser
  run.js                   # Node entry: `node tests/run.js`
  index.html               # browser entry (same test files)
  fakes.js                 # fake agent responses + fake ports
  loop.test.js             # first test + subsequent machine tests
```

**[ASSUMPTION]** Data files are authored as tiny ES modules (`export default …`) rather than
`.json` so they can carry comments and be imported directly with no fetch/build. Easy for
you to edit; easy for tests to import.

---

## 5. Reactive layer

- **Preact** (component/render) + **preact/hooks** (`useState`, `useEffect`, `useReducer`,
  `useSyncExternalStore`) + **htm** (JSX-like tagged templates, no compile).
- All three are downloaded once and committed under `/vendor`. Neither has transitive
  dependencies, satisfying "no recursive dependencies," and vendoring avoids any runtime CDN
  reliance so GitHub Pages is fully self-contained.
- `index.html` uses an **import map** so `src/*` can write `import { h } from 'preact'`:

```html
<script type="importmap">
{
  "imports": {
    "preact": "./vendor/preact.module.js",
    "preact/hooks": "./vendor/hooks.module.js",
    "htm": "./vendor/htm.module.js"
  }
}
</script>
<script type="module" src="./app.js"></script>
```

- The UI subscribes to the core store via `useSyncExternalStore(store.subscribe,
  store.getState)`. UI dispatches **intents** (see §7); it never mutates state directly and
  never calls the provider directly.

---

## 6. State model

One serializable object, persisted to `localStorage` under a versioned key. No backward
compatibility: on version mismatch the session is discarded (with a one-line note in the UI).

```js
// conceptual shape (JSDoc-typed in code)
const session = {
  version: 3,                       // bump => discard old sessions
  config: {
    modelId: "anthropic/claude-sonnet-4.5", // chosen at startup (see data/models.js)
    // API key is NOT stored here; kept under a separate localStorage key, see §8
    credStatus: "unset" | "valid" | "invalid" | "unknown",
    lastValidatedAt: null,
  },
  contract: {                       // alpha: premise + boundaries only
    premise: "",
    boundaries: "",
    // beta adds: tone, arc, heat, lane, personas, editorPriorities,
    //            worldStrictness, sparkLevel, whatGoodMeans, ...
  },
  beats: [                          // ACCEPTED beats only (there is no "rejected beat")
    {
      id, text, wordCount,
      snapshot: { world, contract } // pre-dream snapshot for pop rollback (beta)
    }
  ],
  current: {                        // the beat-in-progress
    phase: "idle" | "writing" | "editing" | "worldCheck" |
           "sparkCheck" | "acceptEligible" | "paused",
    draft: { text: "", wordCount: 0, comments: "" },
    agentOutputs: {                 // latest structured output per role, this beat
      editor: null, world: null, showrunner: null, spark: null
    },
    gates: {                        // see §9
      editor: "pending" | "pass" | "fail",
      world:  "pending" | "pass" | "fail" | "n/a",
      spark:  "pending" | "pass" | "n/a",
      showrunnerEligible: false
    },
    tasteEvents: [ /* comments + sparks for this beat */ ],
    rewindTo: null                  // marker used by interrupt logic (§9)
  },
  world: { /* path -> value map, e.g. "locations.kitchen.door.state": "closed" */ },
  room: [ /* chronological log entries; see §11 */ ],
  usage: { promptTokens: 0, completionTokens: 0, costUsd: 0 } // optional, §12
};
```

Persistence rules:

- The whole `session` (minus the API key) is written to `localStorage` on every committed
  state change (debounced).
- The **API key** is stored separately (`backtick.v3.apikey`) so serializing/logging session
  state never risks leaking it.
- Load-on-boot validates `version`; mismatch => start fresh.

---

## 7. Store, intents, and the UI boundary

- `createStore(initialState)` returns `{ getState, dispatch, subscribe }`.
- `dispatch(intent)` runs the pure `reducer`, then notifies subscribers, then persists.
- Async work (LLM calls) lives in the **orchestrator**, which is *driven by* intents but
  performs effects through injected ports and folds results back in via further dispatches.

Intents (initial set):

```text
CONFIG_SET_MODEL, CONFIG_VALIDATE, CONFIG_CLEAR
CONTRACT_EDIT
START_BEAT
TASTE_COMMENT      // pause + inject comment, rewind to Showrunner
TASTE_SPARK        // (beta) pause + propose/accept/reject/rewrite spark
ACCEPT_BEAT        // only when acceptEligible
POP_BEAT           // remove last accepted beat -> back to in-progress (+rollback in beta)
OPEN_ROOM / CLOSE_ROOM   // pauses/resumes generation
AGENT_RESULT       // internal: orchestrator delivering a parsed agent output
AGENT_ERROR        // internal: provider/parse failure -> Room log + surfaced
```

---

## 8. LLM integration (OpenRouter)

### Provider adapter

`src/core/provider/openrouter.js` exposes a small port:

```js
// all methods take the httpFetch port + apiKey; no globals used
{
  async chat({ model, messages, schema, maxTokens }) -> { json, usage, raw },
  async listModels() -> [{ id, name, ... }],   // GET /models  (also the validate call)
  async validateKey() -> { ok, models? , error? }
}
```

- Endpoint: `POST https://openrouter.ai/api/v1/chat/completions`.
- Headers: `Authorization: Bearer <key>`, `Content-Type: application/json`, plus
  `HTTP-Referer` and `X-Title` (OpenRouter attribution; harmless from a static site).
- **Native JSON mode:** send `response_format`. Preferred:
  `{ type: "json_schema", json_schema: { name, strict: true, schema } }` for models that
  support strict structured outputs; fall back to `{ type: "json_object" }` otherwise.
  Per-model capability is read from the `/models` metadata and cached.
- **Parse safety net:** even with JSON mode, validate against the role's schema (§10). On
  invalid/failed parse, do **one** repair retry ("return only valid JSON matching this
  schema"); if it still fails, emit `AGENT_ERROR` and log to Room. This keeps a bad model
  response from wedging the loop.
- No streaming (per decision) — single request/response per agent turn.

### Credential validation

`validateKey()` performs a lightweight `GET /models` (also reused to render the model
picker). Result drives `config.credStatus`. Reasons for choosing list-models: cheap, no
generation cost, and it doubles as the source of the picker + capability flags.

### Model menu

`data/models.js` (user-editable) defines the three startup options:

```js
export default [
  { id: "anthropic/claude-sonnet-4.5", label: "Sonnet (latest)" },
  { id: "openai/gpt-...",              label: "GPT (latest)" },
  { id: "x-ai/grok-...",               label: "Grok (latest) — for explicit" }
];
```

**[ASSUMPTION]** Exact slugs are pinned here and are expected to be edited/verified against
the live `/models` list; there is no guaranteed `…-latest` alias on OpenRouter. One model is
chosen at startup and used for **all roles** this run (per the notes' "one model first").

---

## 9. The loop, gates, and interrupts

### Phase machine (alpha)

```text
idle
  START_BEAT
    -> Showrunner (orchestrate) -> chooses next agent
writing        : Writer drafts -> draft.text, wordCount
editing        : Editor -> {status, issues, notes}; sets gate.editor
   revise -> Showrunner reconsiders -> back to writing (with distilled feedback)
   pass   -> Showrunner
[worldCheck]   : (beta) World check -> gate.world
[sparkCheck]   : (beta) Showrunner Spark Check -> gate.spark
acceptEligible : all required gates pass AND showrunnerEligible == true
  ACCEPT_BEAT -> push to beats[], (beta) run World/Showrunner dream phases, snapshot,
                 reset current, loop or wait
```

- **Auto-run:** once `START_BEAT` fires, the orchestrator advances Showrunner → agents
  automatically, stopping only at `acceptEligible` (waiting for Taste) or on a Taste
  interrupt, Room open, or error. (Per §4/§5 defaults you confirmed.)
- **Gates** live in `gates.js`, evaluated purely from `current.agentOutputs`:
  - `editor`: pass iff last Editor `status === "pass"`.
  - `world`: (beta) pass iff last World check `status === "pass"`; `n/a` in alpha.
  - `spark`: (beta) pass iff Showrunner Spark Check `spark_status !== "needed"`; `n/a` alpha.
  - `showrunnerEligible`: Showrunner explicitly declared the beat accept-eligible.
  - **Accept button** is enabled iff every non-`n/a` gate is `pass` and
    `showrunnerEligible`.

### Interrupts (Comment, and beta Spark)

Per the notes: a Taste interrupt **rewinds to the most recent Showrunner turn**. Concretely:

1. Set `phase = paused`, record the Taste event on `current.tasteEvents`.
2. Preserve existing `agentOutputs` (prior work is kept, not discarded).
3. Re-invoke Showrunner with full beat state **plus** the new Taste input; it re-orchestrates
   from there (may re-call Writer with guidance, or re-run a gate).

This gives targeted redirection without redoing every step.

### Pop-beat

- **Alpha:** `POP_BEAT` removes the last entry of `beats[]`, restores it as
  `current` (or discards, by a flag), so Taste can take a different early course.
- **Beta:** because World/contract dream ops ran at acceptance, popping restores the beat's
  stored `snapshot.{world,contract}` to reverse those ops cleanly. Snapshots are taken at
  accept time precisely to make pop lossless.

---

## 10. Agent I/O contracts (structured core, voiced margin)

Each role has a JSON schema in `schemas.js`; the freeform voice lives in a bounded
`comments`/`notes` field. These mirror the notes.

**Writer** (prose is the payload; small structured wrapper):

```json
{ "text": "…the beat…", "comments": "brief intent note (optional)" }
```

**Editor:**

```json
{
  "status": "pass" | "revise",
  "comments": "optional voice",
  "issues": [
    { "type": "string", "target": "quoted text", "note": "complaint", "suggestion": "…" }
  ]
}
```
Issues capped (≤ 3). No severity field for v3.0.

**World — check** (beta):

```json
{ "status": "pass" | "revise",
  "issues": [ { "target": "text|path", "note": "contradiction", "suggestion": "…" } ] }
```

**World — dream** (beta):

```json
{ "ops": [ { "op": "upsert|delete|note_uncertain", "path": "…", "value": "…", "source": "…" } ],
  "comments": "optional" }
```

**Showrunner — orchestration:**

```json
{
  "next": "writer" | "editor" | "world" | "accept_eligible",
  "instruction": "optional guidance for that agent",
  "spark_check": { "spark_status": "ok" | "needed", "spark_pressure": "…" }, // beta, when relevant
  "comments": "optional voice"
}
```

**Spark Check** is a field on Showrunner output (not a separate role), per the notes.

### Prompt assembly

`agents.js` builds each role's `messages` from: the role **system prompt** (`data/prompts/*`),
the **style guide** (Editor), the relevant **contract** slice, the **story so far** (accepted
beats, full text), the **current draft**, **relevant agent context** (e.g. Editor's last
feedback), **world snapshot** (when continuity matters), and any **Showrunner instruction**.
Past Editor feedback is **not** accumulated raw across beats — only distilled into the
contract (beta) — matching the notes' Writer-context rule.

---

## 11. Room log

Every meaningful event appends a Room entry:

```js
{ id, ts, kind: "phase" | "agent" | "taste" | "dream" | "error",
  title: "Editor: flagged vagueness",
  summary: "1-line",
  detail: { prompt, rawOutput, parsed, ops?, comment? } }  // shown on expand
```

- Opening Room **pauses** generation; closing **resumes**.
- Chips on the Beat screen reflect current gate/agent status; tapping a chip opens Room
  filtered to that source.

---

## 12. Cost / token tracking (optional, easy-only)

OpenRouter returns `usage` (prompt/completion tokens; often a cost figure) per response.
`usage` is accumulated on the session and displayed **only in the Room screen** header
(never the main Beat window), per your preference. If a given model/response omits cost, show
tokens only. This is cheap to wire from data already in the response, so it's in.

---

## 13. UI design (mobile-first)

**Beat screen (default):**

- Top handle: **History** (opens accepted beats; must not compete with current beat).
- Main area: current beat/draft text — "text owns the screen."
- A **subtle word count** near the beat text (muted, small) so Writer bloat is monitorable;
  **no hard guardrail** yet.
- Below text: compact **agent/status chips** (Editor / World / Spark / Showrunner).
- Bottom bar: **Comment**, **Spark** (stubbed in alpha), **Accept** (disabled until eligible).
- A **Pop** affordance in History (remove last accepted beat).

**Room screen:** chronological event list, expandable entries, token/cost summary. No
persistent side rail or big Room button — Room is reached via chips.

**Configure screen:** enter API key, pick startup model, **Validate** (list-models),
show cred/model status, **Clear** stored credentials.

Responsive: mobile-first, but layout should remain usable on desktop widths.

---

## 14. Testing strategy — "fake the minds, test the machine"

- **Runs headless:** `node tests/run.js` (Node 20+, no deps). Same test files also load in
  `tests/index.html` for in-browser runs. A ~40-line `harness.js` provides
  `describe/it/expect` for both environments; **no CI**.
- **Fakes:** `fakes.js` supplies (a) scripted agent responses and (b) fake ports
  (in-memory storage, a fake `httpFetch` returning canned bodies, fixed clock, seeded RNG).
  The core is constructed with these ports, so no browser and no network are needed.
- A test is a frozen moment: **Given** story/loop/gate state, **When** an agent returns a
  specific structured response, **Then** assert routing, state, gate flags, and
  enable/disable of actions.

**First test (must pass in the alpha slice):**

1. Writer provides a draft beat.
2. Fake Editor returns `status: "revise"` with one issue.
3. Assert: `gates.editor === "fail"`, issue/comment stored, orchestrator routes back toward
   Writer (via Showrunner), `Accept` remains disabled, and the Editor feedback is present in
   state/Room.

---

## 15. Alpha vs. Beta → module mapping

**Alpha (minimal viable instrument):**

- `store`, `reducer`, `orchestrator`, `gates` (Editor + Showrunner eligibility only).
- `provider/openrouter` (chat + validate), Configure screen.
- Roles: Showrunner, Writer, Editor. Contract = premise + boundaries.
- Beat screen + chips + Room view; Comment + Accept; Spark button present but stubbed.
- Pop = simple removal/restore (no dream rollback yet).
- First test green, headless.

**Beta (increments):**

- World agent (check + dream) and `world.js` op apply/rollback.
- Spark Check + curated `data/sparks.js` + Spark interaction mechanic.
- Showrunner dreaming phase (`contract.js` op apply/rollback) — evolving contract.
- Round Zero (personas/ingredients/config) and full contract fields.
- Pop-beat snapshot rollback of World/contract dream ops.
- More tests: edge cases, spark acceptance, world consistency.

---

## 16. Build order (small, verifiable slices)

1. Static skeleton: `index.html`, `styles.css`, `app.js`, import map, vendored Preact/htm,
   "hello beat" render. Confirm it serves on GitHub Pages from a subpath.
2. Core `store` + `reducer` + state model + persistence (with injected ports).
3. Test harness + fakes + **first test** (headless).
4. Minimal Showrunner/Writer/Editor loop + gates driven by fakes; then wire real OpenRouter.
5. Beat screen UI (text, word count, chips, bottom bar).
6. Room view (log + expand + chip filtering + token/cost summary).
7. Comment / Accept / Pop behavior; Spark stub.
8. Expand toward beta features.

---

## 17. Open assumptions to confirm (tracked)

1. Model selection stays manual/one-per-run; "Grok for explicit" is guidance, not routing.
2. Model slugs pinned+editable in `data/models.js`; verified against live `/models`.
3. Core is browser-global-free with injected ports (required for headless tests).
4. Preact + htm vendored into `/vendor` (no CDN).
5. Pop-beat gets true dream-op rollback in beta via per-beat snapshots.
6. No separate heat/lane control in alpha; model choice + boundaries text suffice.
7. Data/content files authored as small ES modules (comment-friendly, no fetch/build).
