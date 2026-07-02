import { describe, it, expect } from "./harness.js";
import { createStore } from "../src/core/store.js";
import { createOrchestrator } from "../src/core/orchestrator.js";
import { isAcceptEligible } from "../src/core/gates.js";
import {
  createScriptedProvider,
  createTestPorts,
  createTestState,
  waitFor,
} from "./fakes.js";

describe("loop", () => {
  it("Editor revise routes back toward Writer with gate fail and Accept disabled", async () => {
    const ports = createTestPorts();
    const provider = createScriptedProvider([
      { json: { next: "writer", instruction: "Draft the opening beat." } },
      {
        json: {
          text: "Mara found the kitchen door stuck, humming with salt air.",
          comments: "Open on concrete detail.",
        },
      },
      { json: { next: "editor" } },
      {
        json: {
          status: "revise",
          comments:
            "The door image is doing that LLM thing where it pretends to be symbolic without earning it.",
          issues: [
            {
              type: "lazy_metaphor",
              target: "humming with salt air",
              note: "Familiar atmospheric cliché.",
              suggestion: "Replace with a concrete physical reaction.",
            },
          ],
        },
      },
    ]);

    const store = createStore(ports, {
      initialState: createTestState(),
    });

    const orch = createOrchestrator({
      store,
      ports,
      provider,
      getApiKey: () => "test-key",
    });

    store.dispatch({ type: "START_BEAT" });

    await waitFor(() => store.getState().current.gates.editor === "fail");
    orch.destroy();

    store.dispatch({
      type: "AGENT_RESULT",
      role: "showrunner",
      output: { next: "writer", instruction: "Ground the door in physical detail." },
      meta: { summary: "next → writer" },
    });

    const state = store.getState();

    expect(state.current.gates.editor).toBe("fail");
    expect(state.current.agentOutputs.editor.status).toBe("revise");
    expect(state.current.agentOutputs.editor.issues.length).toBe(1);
    expect(state.current.agentOutputs.editor.comments).toContain("symbolic");
    expect(state.current.agentOutputs.showrunner.next).toBe("writer");
    expect(state.current.pendingAgent).toBe("writer");
    expect(isAcceptEligible(state.current.gates)).toBeFalsy();
    expect(state.room.some((e) => e.title.includes("Editor"))).toBeTruthy();
  });
});
