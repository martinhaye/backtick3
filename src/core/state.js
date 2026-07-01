import models from "../../data/models.js";

export const SESSION_VERSION = 3;

/** @typedef {'idle'|'writing'|'editing'|'worldCheck'|'sparkCheck'|'acceptEligible'|'paused'} Phase */
/** @typedef {'pending'|'pass'|'fail'|'n/a'} GateStatus */

/**
 * @typedef {object} SessionState
 * @property {number} version
 * @property {{ modelId: string, credStatus: 'unset'|'valid'|'invalid'|'unknown', lastValidatedAt: number|null }} config
 * @property {{ premise: string, boundaries: string }} contract
 * @property {Array<{id:string,text:string,wordCount:number}>} beats
 * @property {object} current
 * @property {Record<string,string>} world
 * @property {Array<object>} room
 * @property {{ promptTokens: number, completionTokens: number, costUsd: number }} usage
 * @property {{ screen: 'beat'|'room'|'configure', roomFilter: string|null, historyOpen: boolean, generationPaused: boolean }} ui
 */

/** @returns {SessionState['current']} */
export function createEmptyCurrent() {
  return {
    phase: "idle",
    draft: { text: "", wordCount: 0, comments: "" },
    agentOutputs: { editor: null, world: null, showrunner: null, spark: null },
    gates: {
      editor: "pending",
      world: "n/a",
      spark: "n/a",
      showrunnerEligible: false,
    },
    tasteEvents: [],
    rewindTo: null,
    pendingAgent: null,
    lastShowrunnerAt: null,
  };
}

/** @param {Partial<SessionState>} [overrides] */
export function createInitialState(overrides = {}) {
  return {
    version: SESSION_VERSION,
    config: {
      modelId: models[0].id,
      credStatus: "unset",
      lastValidatedAt: null,
    },
    contract: { premise: "", boundaries: "" },
    beats: [],
    current: createEmptyCurrent(),
    world: {},
    room: [],
    usage: { promptTokens: 0, completionTokens: 0, costUsd: 0 },
    ui: {
      screen: "beat",
      roomFilter: null,
      historyOpen: false,
      generationPaused: false,
    },
    ...overrides,
  };
}

/** @param {string} text */
export function countWords(text) {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}
