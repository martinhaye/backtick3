import { html } from "./html.js";
import { useBacktick } from "./storeContext.js";
import { Chip } from "./components/Chip.js";
import { isAcceptEligible } from "../core/gates.js";

const IDLE_PLACEHOLDER =
  "The instrument hums, empty and waiting. Press Start when you're ready to draft the next beat.";

export function BeatScreen() {
  const { state, dispatch } = useBacktick();
  const { current, beats, ui } = state;
  const beatText =
    current.draft.text ||
    (current.phase === "idle" ? IDLE_PLACEHOLDER : "…");

  const acceptReady = isAcceptEligible(current.gates);
  const isIdle = current.phase === "idle";

  return html`
    <div class="beat-screen">
      <header class="top-handle">
        <button class="handle-btn" type="button" onClick=${() => dispatch({ type: "TOGGLE_HISTORY" })}>
          History${beats.length ? ` (${beats.length})` : ""}
        </button>
        <button class="handle-btn" type="button" onClick=${() => dispatch({ type: "SET_SCREEN", screen: "configure" })}>
          Configure
        </button>
      </header>

      ${ui.historyOpen &&
      html`
        <section class="history-panel" aria-label="Accepted beats">
          <ul class="history-list">
            ${beats.map(
              (b, i) => html`
                <li class="history-item">
                  <span class="history-index">#${i + 1}</span>
                  <p>${b.text}</p>
                </li>
              `
            )}
          </ul>
          ${beats.length > 0 &&
          html`
            <button class="handle-btn history-pop" type="button" onClick=${() => dispatch({ type: "POP_BEAT" })}>
              Pop last beat
            </button>
          `}
          <button class="handle-btn" type="button" onClick=${() => dispatch({ type: "TOGGLE_HISTORY" })}>Close</button>
        </section>
      `}

      <main class="beat-main">
        <p class="beat-text">${beatText}</p>
        <div class="beat-meta">
          <span class="word-count">${current.draft.wordCount} words</span>
          ${current.phase !== "idle" && html`<span class="phase-label">${current.phase}</span>`}
        </div>
      </main>

      <nav class="chips" aria-label="Agent status">
        <${Chip}
          label="Editor"
          status=${current.gates.editor}
          onClick=${() => dispatch({ type: "OPEN_ROOM", filter: "editor" })}
        />
        <${Chip} label="World" status=${current.gates.world} />
        <${Chip} label="Spark" status=${current.gates.spark} />
        <${Chip}
          label="Showrunner"
          status=${current.gates.showrunnerEligible ? "pass" : "pending"}
          onClick=${() => dispatch({ type: "OPEN_ROOM", filter: "showrunner" })}
        />
      </nav>

      <footer class="bottom-bar">
        ${isIdle
          ? html`
              <button class="bar-btn bar-btn--start" type="button" onClick=${() => dispatch({ type: "START_BEAT" })}>
                Start beat
              </button>
            `
          : html`
              <button
                class="bar-btn"
                type="button"
                disabled=${current.phase === "acceptEligible"}
                onClick=${() => {
                  const text = prompt("Taste comment (pressure for Showrunner):");
                  if (text?.trim()) {
                    dispatch({ type: "TASTE_COMMENT", text: text.trim() });
                    dispatch({ type: "TASTE_COMMENT_RESUME" });
                  }
                }}
              >
                Comment
              </button>
              <button class="bar-btn" type="button" disabled title="Coming in beta">Spark</button>
              <button
                class="bar-btn bar-btn--accept"
                type="button"
                disabled=${!acceptReady}
                onClick=${() => dispatch({ type: "ACCEPT_BEAT" })}
              >
                Accept
              </button>
            `}
      </footer>
    </div>
  `;
}
