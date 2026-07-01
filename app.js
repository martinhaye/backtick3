// Composition root: wires browser ports → core store → orchestrator → Preact UI.

import { h, render } from "preact";
import htm from "htm";
import { App } from "./src/ui/App.js";
import { setStore } from "./src/ui/storeContext.js";
import { createBrowserPorts } from "./src/core/ports.js";
import { createStore } from "./src/core/store.js";
import { createOrchestrator } from "./src/core/orchestrator.js";
import { createOpenRouterProvider } from "./src/core/provider/openrouter.js";

const html = htm.bind(h);

const ports = createBrowserPorts();
const store = createStore(ports);
setStore(store);

createOrchestrator({
  store,
  ports,
  provider: createOpenRouterProvider(),
});

const mount = document.getElementById("app");
render(html`<${App} />`, mount);
