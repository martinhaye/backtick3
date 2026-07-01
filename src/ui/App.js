// Top-level screen switch. Step 1 only shows the Beat screen; Room and Configure
// screens (and real state-driven navigation) arrive in later steps.
import { useState } from "preact/hooks";
import { html } from "./html.js";
import { BeatScreen } from "./BeatScreen.js";

export function App() {
  const [screen] = useState("beat");

  return html`
    <div class="app-root">
      ${screen === "beat" && html`<${BeatScreen} />`}
    </div>
  `;
}
