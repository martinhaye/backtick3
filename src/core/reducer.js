import { evaluateGates, isAcceptEligible } from "./gates.js";
import { makeRoomEntry } from "./log.js";
import { makeId } from "./ids.js";
import {
  countWords,
  createEmptyCurrent,
  createInitialState,
  SESSION_VERSION,
} from "./state.js";

export { createInitialState, SESSION_VERSION };

/**
 * @param {import('./state.js').SessionState} state
 * @param {object} intent
 */
export function reducer(state, intent) {
  switch (intent.type) {
    case "CONFIG_SET_MODEL":
      return {
        ...state,
        config: { ...state.config, modelId: intent.modelId },
      };

    case "CONFIG_VALIDATE_RESULT":
      return {
        ...state,
        config: {
          ...state.config,
          credStatus: intent.ok ? "valid" : "invalid",
          lastValidatedAt: intent.at,
        },
      };

    case "CONFIG_CLEAR":
      return {
        ...state,
        config: {
          ...state.config,
          credStatus: "unset",
          lastValidatedAt: null,
        },
      };

    case "CONTRACT_EDIT":
      return {
        ...state,
        contract: { ...state.contract, ...intent.patch },
      };

    case "START_BEAT":
      return {
        ...state,
        current: {
          ...createEmptyCurrent(),
          phase: "writing",
          pendingAgent: "showrunner",
        },
        ui: { ...state.ui, generationPaused: false },
      };

    case "AGENT_RESULT":
      return applyAgentResult(state, intent);

    case "AGENT_ERROR":
      return {
        ...state,
        current: {
          ...state.current,
          pendingAgent: null,
          phase: state.current.phase === "acceptEligible" ? "acceptEligible" : "paused",
        },
        room: [
          ...state.room,
          makeRoomEntry(intent.ports, {
            kind: "error",
            title: `${intent.role}: error`,
            summary: intent.message,
            detail: { error: intent.message, rawOutput: intent.raw },
          }),
        ],
      };

    case "TASTE_COMMENT":
      return {
        ...state,
        current: {
          ...state.current,
          phase: "paused",
          pendingAgent: null,
          tasteEvents: [
            ...state.current.tasteEvents,
            { id: makeId(intent.ports), kind: "comment", text: intent.text, ts: intent.ports.clock.now() },
          ],
          rewindTo: state.current.lastShowrunnerAt,
        },
        ui: { ...state.ui, generationPaused: true },
        room: [
          ...state.room,
          makeRoomEntry(intent.ports, {
            kind: "taste",
            title: "Taste: comment",
            summary: intent.text.slice(0, 80),
            detail: { comment: intent.text },
          }),
        ],
      };

    case "TASTE_COMMENT_RESUME":
      return {
        ...state,
        current: {
          ...state.current,
          phase: "writing",
          pendingAgent: "showrunner",
        },
        ui: { ...state.ui, generationPaused: false },
      };

    case "ACCEPT_BEAT": {
      if (!isAcceptEligible(state.current.gates)) return state;
      const beat = {
        id: makeId(intent.ports),
        text: state.current.draft.text,
        wordCount: state.current.draft.wordCount,
      };
      return {
        ...state,
        beats: [...state.beats, beat],
        current: createEmptyCurrent(),
        room: [
          ...state.room,
          makeRoomEntry(intent.ports, {
            kind: "phase",
            title: "Beat accepted",
            summary: `${beat.wordCount} words`,
            detail: { text: beat.text },
          }),
        ],
      };
    }

    case "POP_BEAT": {
      if (state.beats.length === 0) return state;
      const beats = [...state.beats];
      const last = beats.pop();
      return {
        ...state,
        beats,
        current: {
          ...createEmptyCurrent(),
          phase: "writing",
          draft: { text: last.text, wordCount: last.wordCount, comments: "" },
          pendingAgent: "showrunner",
        },
        room: [
          ...state.room,
          makeRoomEntry(intent.ports, {
            kind: "phase",
            title: "Pop beat",
            summary: "Restored last accepted beat to in-progress",
            detail: { text: last.text },
          }),
        ],
      };
    }

    case "OPEN_ROOM":
      return {
        ...state,
        ui: {
          ...state.ui,
          screen: "room",
          roomFilter: intent.filter ?? null,
          generationPaused: true,
        },
        current: { ...state.current, pendingAgent: null },
      };

    case "CLOSE_ROOM":
      return resumeAfterRoom(state);

    case "SET_SCREEN":
      return {
        ...state,
        ui: { ...state.ui, screen: intent.screen },
      };

    case "TOGGLE_HISTORY":
      return {
        ...state,
        ui: { ...state.ui, historyOpen: !state.ui.historyOpen },
      };

    case "USAGE_ADD":
      return {
        ...state,
        usage: {
          promptTokens: state.usage.promptTokens + (intent.usage?.promptTokens ?? 0),
          completionTokens: state.usage.completionTokens + (intent.usage?.completionTokens ?? 0),
          costUsd: state.usage.costUsd + (intent.usage?.costUsd ?? 0),
        },
      };

    case "HYDRATE":
      return intent.state;

    default:
      return state;
  }
}

/** @param {import('./state.js').SessionState} state */
function resumeAfterRoom(state) {
  const next = {
    ...state,
    ui: {
      ...state.ui,
      screen: "beat",
      roomFilter: null,
      generationPaused: false,
    },
  };
  if (state.current.phase === "acceptEligible") {
    return next;
  }
  if (state.current.pendingAgent) {
    return next;
  }
  if (state.current.phase !== "idle" && state.current.phase !== "paused") {
    return {
      ...next,
      current: { ...state.current, pendingAgent: "showrunner" },
    };
  }
  return next;
}

/** @param {import('./state.js').SessionState} state */
function applyAgentResult(state, intent) {
  const { role, output, meta, ports } = intent;
  const agentOutputs = { ...state.current.agentOutputs, [role]: output };
  let current = {
    ...state.current,
    agentOutputs,
    pendingAgent: null,
  };

  let roomTitle = `${capitalize(role)}: turn`;
  let roomSummary = meta?.summary ?? "completed";
  const roomDetail = {
    prompt: meta?.prompt,
    rawOutput: meta?.raw,
    parsed: output,
  };

  if (role === "writer") {
    const text = output.text ?? "";
    current = {
      ...current,
      phase: "writing",
      draft: {
        text,
        wordCount: countWords(text),
        comments: output.comments ?? "",
      },
      pendingAgent: state.ui.generationPaused ? null : "showrunner",
    };
    roomTitle = "Writer: draft";
    roomSummary = `${current.draft.wordCount} words`;
  } else if (role === "editor") {
    current = {
      ...current,
      phase: "editing",
      pendingAgent: state.ui.generationPaused ? null : "showrunner",
    };
    roomTitle = output.status === "pass" ? "Editor: pass" : "Editor: revise";
    roomSummary =
      output.comments?.slice(0, 80) ||
      (output.issues?.[0]?.note ?? output.status);
  } else if (role === "showrunner") {
    current.lastShowrunnerAt = ports.clock.now();
    if (output.next === "writer") {
      current.phase = "writing";
      current.pendingAgent = state.ui.generationPaused ? null : "writer";
    } else if (output.next === "editor") {
      current.phase = "editing";
      current.pendingAgent = state.ui.generationPaused ? null : "editor";
    } else if (output.next === "accept_eligible") {
      current.phase = "acceptEligible";
      current.pendingAgent = null;
    }
    roomTitle = "Showrunner: orchestrate";
    roomSummary = `next → ${output.next}`;
  }

  const gates = evaluateGates({ ...state, current });

  return {
    ...state,
    current: { ...current, gates },
    room: [
      ...state.room,
      makeRoomEntry(ports, {
        kind: role === "showrunner" ? "phase" : "agent",
        title: roomTitle,
        summary: roomSummary,
        detail: roomDetail,
        source: role,
      }),
    ],
  };
}

/** @param {string} s */
function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
