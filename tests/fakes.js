import { createMemoryPorts } from "../src/core/ports.js";
import { createInitialState } from "../src/core/state.js";

/**
 * Scripted provider: each chat() call dequeues the next canned response.
 * @param {Array<{ json: object, usage?: object, raw?: string }>} script
 */
export function createScriptedProvider(script) {
  let i = 0;
  return {
    async chat() {
      const item = script[i++];
      if (!item) throw new Error(`Script exhausted at call ${i}`);
      return {
        json: item.json,
        usage: item.usage ?? { promptTokens: 10, completionTokens: 20, costUsd: 0 },
        raw: item.raw ?? JSON.stringify(item.json),
      };
    },
    async validateKey() {
      return { ok: true, models: [] };
    },
  };
}

/** @param {object} [overrides] */
export function createTestPorts(overrides = {}) {
  return createMemoryPorts(overrides);
}

/** @param {Partial<import('../src/core/state.js').SessionState>} [overrides] */
export function createTestState(overrides = {}) {
  return createInitialState({
    contract: { premise: "A lighthouse at the edge of memory.", boundaries: "No gore." },
    ...overrides,
  });
}

/**
 * Run orchestrator until pendingAgent is null and not busy.
 * @param {import('../src/core/orchestrator.js').ReturnType<typeof import('../src/core/orchestrator.js').createOrchestrator>} orch
 * @param {import('../src/core/store.js').ReturnType<typeof import('../src/core/store.js').createStore>} store
 * @param {number} [maxTicks]
 */
export async function drainOrchestrator(orch, store, maxTicks = 30) {
  for (let n = 0; n < maxTicks; n++) {
    await orch._tick();
    const state = store.getState();
    if (!state.current.pendingAgent && state.current.phase !== "writing" && state.current.phase !== "editing") {
      // may still be mid-chain; wait a microtask
    }
    await new Promise((r) => setTimeout(r, 0));
    const s = store.getState();
    if (s.current.phase === "acceptEligible" || (s.current.phase === "editing" && !s.current.pendingAgent)) {
      return s;
    }
    if (s.current.agentOutputs.editor?.status === "revise" && !s.current.pendingAgent && s.current.phase === "editing") {
      return s;
    }
  }
  return store.getState();
}

/** @param {() => boolean} predicate @param {number} [max] */
export async function waitFor(predicate, max = 40) {
  for (let i = 0; i < max; i++) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("waitFor timeout");
}
