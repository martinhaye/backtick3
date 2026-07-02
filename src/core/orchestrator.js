import { buildMessages, getSchema, validateParsed } from "./agents.js";
import { assertValidAgentJson } from "./provider/openrouter.js";
import { loadApiKey } from "./store.js";

/**
 * @param {object} deps
 * @param {import('./store.js').ReturnType<typeof import('./store.js').createStore>} deps.store
 * @param {import('./ports.js').Ports} deps.ports
 * @param {import('./provider/types.js').ProviderPort} deps.provider
 * @param {() => string} [deps.getApiKey]
 */
export function createOrchestrator({ store, ports, provider, getApiKey = () => loadApiKey(ports) }) {
  let busy = false;

  const unsubscribe = store.subscribe(() => {
    queueMicrotask(() => tick());
  });

  queueMicrotask(() => tick());

  async function tick() {
    const state = store.getState();
    if (busy) return;
    if (state.ui.generationPaused) return;
    if (state.current.phase === "acceptEligible" || state.current.phase === "idle") return;

    const role = state.current.pendingAgent;
    if (!role) return;

    busy = true;
    try {
      await runAgent(role, state);
    } finally {
      busy = false;
      const next = store.getState();
      if (next.current.pendingAgent && !next.ui.generationPaused) {
        queueMicrotask(() => tick());
      }
    }
  }

  /** @param {'showrunner'|'writer'|'editor'} role */
  async function runAgent(role, state) {
    const apiKey = getApiKey();
    if (!apiKey) {
      store.dispatch({
        type: "AGENT_ERROR",
        role,
        message: "API key not set — open Configure to add credentials.",
      });
      return;
    }

    const showrunnerInstruction = state.current.agentOutputs.showrunner?.instruction;
    const instruction = role === "showrunner" ? undefined : showrunnerInstruction;
    const messages = buildMessages(state, role, instruction);
    const schema = getSchema(role);

    try {
      const result = await provider.chat({
        httpFetch: ports.httpFetch,
        apiKey,
        model: state.config.modelId,
        messages,
        schema,
      });

      const json = assertValidAgentJson(result.json, role);
      if (!validateParsed(json, role)) {
        throw new Error(`Parsed ${role} output failed validation`);
      }

      store.dispatch({ type: "USAGE_ADD", usage: result.usage });
      store.dispatch({
        type: "AGENT_RESULT",
        role,
        output: json,
        meta: {
          prompt: messages,
          raw: result.raw,
          summary: summarize(role, json),
        },
      });
    } catch (err) {
      store.dispatch({
        type: "AGENT_ERROR",
        role,
        message: String(err?.message ?? err),
      });
    }
  }

  return {
    destroy: () => unsubscribe(),
    /** exposed for tests */
    _tick: tick,
  };
}

/** @param {'showrunner'|'writer'|'editor'} role @param {object} json */
function summarize(role, json) {
  if (role === "writer") return `${(json.text ?? "").split(/\s+/).filter(Boolean).length} words`;
  if (role === "editor") return json.comments || json.issues?.[0]?.note || json.status;
  if (role === "showrunner") return `next → ${json.next}`;
  return "done";
}
