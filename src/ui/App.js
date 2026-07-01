import { html } from "./html.js";
import { BeatScreen } from "./BeatScreen.js";
import { RoomScreen } from "./RoomScreen.js";
import { ConfigureScreen } from "./ConfigureScreen.js";
import { useBacktick } from "./storeContext.js";

export function App() {
  const { state } = useBacktick();
  const screen = state.ui.screen;

  return html`
    <div class="app-root">
      ${screen === "beat" && html`<${BeatScreen} />`}
      ${screen === "room" && html`<${RoomScreen} />`}
      ${screen === "configure" && html`<${ConfigureScreen} />`}
    </div>
  `;
}
