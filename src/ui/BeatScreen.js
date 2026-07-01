// Beat screen skeleton — the primary phone-first surface. "Text owns the screen."
//
// Step 1 renders placeholder content and non-functional controls so the full layout
// exists to build against. Wiring (real beat text, chips from gate state, and the
// Comment / Spark / Accept behavior) is added in later steps.
import { html } from "./html.js";

const PLACEHOLDER_BEAT =
  "The instrument hums, empty and waiting. No beat has been written yet — " +
  "this is the stage where the current beat will live, owning the screen.";

function wordCount(text) {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}

export function BeatScreen() {
  const beatText = PLACEHOLDER_BEAT;

  return html`
    <div class="beat-screen">
      <header class="top-handle">
        <button class="handle-btn" type="button" disabled>History</button>
        <span class="brand">Backtick</span>
      </header>

      <main class="beat-main">
        <p class="beat-text">${beatText}</p>
        <div class="beat-meta">
          <span class="word-count" title="Beat word count">${wordCount(beatText)} words</span>
        </div>
      </main>

      <nav class="chips" aria-label="Agent status">
        <span class="chip chip--pending">Editor</span>
        <span class="chip chip--na">World</span>
        <span class="chip chip--na">Spark</span>
        <span class="chip chip--pending">Showrunner</span>
      </nav>

      <footer class="bottom-bar">
        <button class="bar-btn" type="button" disabled>Comment</button>
        <button class="bar-btn" type="button" disabled title="Coming in beta">Spark</button>
        <button class="bar-btn bar-btn--accept" type="button" disabled>Accept</button>
      </footer>
    </div>
  `;
}
