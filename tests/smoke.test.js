import "./register-loader.mjs";
import { describe, it, expect } from "./harness.js";
import { createStore } from "../src/core/store.js";
import { createMemoryPorts } from "../src/core/ports.js";
import { createTestState } from "./fakes.js";
import { installDomStub } from "./dom-stub.js";

const UI_MODULES = [
  "src/ui/html.js",
  "src/ui/storeContext.js",
  "src/ui/components/Chip.js",
  "src/ui/BeatScreen.js",
  "src/ui/RoomScreen.js",
  "src/ui/ConfigureScreen.js",
  "src/ui/App.js",
];

const CORE_MODULES = [
  "src/core/state.js",
  "src/core/reducer.js",
  "src/core/store.js",
  "src/core/gates.js",
  "src/core/agents.js",
  "src/core/orchestrator.js",
  "src/core/provider/openrouter.js",
  "data/models.js",
  "data/prompts/showrunner.js",
];

describe("smoke", () => {
  for (const mod of CORE_MODULES) {
    it(`loads ${mod}`, async () => {
      const ns = await import(`../${mod}`);
      expect(ns).toBeTruthy();
    });
  }

  for (const mod of UI_MODULES) {
    it(`loads ${mod}`, async () => {
      const ns = await import(`../${mod}`);
      expect(ns).toBeTruthy();
    });
  }

  it("loads composition root app.js", async () => {
    installDomStub();
    const ns = await import("../app.js");
    expect(ns).toBeTruthy();
  });

  it("renders App without throwing when store is wired", async () => {
    installDomStub();
    const { setStore } = await import("../src/ui/storeContext.js");
    const { App } = await import("../src/ui/App.js");
    const { h, render } = await import("preact");
    const htm = (await import("htm")).default;
    const html = htm.bind(h);

    const ports = createMemoryPorts();
    const store = createStore(ports, { initialState: createTestState() });
    setStore(store);

    const mount = document.getElementById("app");
    render(html`<${App} />`, mount);
    expect(mount.childNodes.length).toBeTruthy();
  });
});
