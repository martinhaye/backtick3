// Composition root. For step 1 this only mounts the Beat-screen skeleton so we can
// confirm the vendored Preact + htm stack renders and deploys on GitHub Pages.
// Later steps wire the core store, ports, and the real orchestration loop in here.

import { h, render } from "preact";
import htm from "htm";
import { App } from "./src/ui/App.js";

const html = htm.bind(h);

const mount = document.getElementById("app");
render(html`<${App} />`, mount);
