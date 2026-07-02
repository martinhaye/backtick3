import { useState } from "preact/hooks";
import { html } from "./html.js";
import { useBacktick } from "./storeContext.js";

/** @param {object} props @param {object} props.entry */
function LogEntry({ entry }) {
  const [open, setOpen] = useState(false);
  return html`
    <article class="log-entry">
      <button class="log-entry__head" type="button" onClick=${() => setOpen(!open)}>
        <span class="log-entry__title">${entry.title}</span>
        <span class="log-entry__summary">${entry.summary}</span>
      </button>
      ${open &&
      html`
        <div class="log-entry__detail">
          ${entry.detail?.comment && html`<p><strong>Comment:</strong> ${entry.detail.comment}</p>`}
          ${entry.detail?.parsed &&
          html`<pre class="log-pre">${JSON.stringify(entry.detail.parsed, null, 2)}</pre>`}
          ${entry.detail?.rawOutput && html`<pre class="log-pre log-pre--muted">${entry.detail.rawOutput}</pre>`}
          ${entry.detail?.error && html`<p class="log-error">${entry.detail.error}</p>`}
        </div>
      `}
    </article>
  `;
}

export function RoomScreen() {
  const { state, dispatch } = useBacktick();
  const { room, usage, ui } = state;
  const filter = ui.roomFilter;
  const entries = filter
    ? room.filter((e) => e.source === filter || e.title.toLowerCase().includes(filter))
    : room;

  const costLine =
    usage.costUsd > 0
      ? `$${usage.costUsd.toFixed(4)} · ${usage.promptTokens + usage.completionTokens} tokens`
      : `${usage.promptTokens + usage.completionTokens} tokens`;

  return html`
    <div class="room-screen">
      <header class="room-header">
        <button class="handle-btn" type="button" onClick=${() => dispatch({ type: "CLOSE_ROOM" })}>← Beat</button>
        <h1 class="room-title">Room${filter ? ` · ${filter}` : ""}</h1>
        <span class="usage-summary" title="Session usage">${costLine}</span>
      </header>

      <div class="room-list">
        ${entries.length === 0
          ? html`<p class="room-empty">No events yet.</p>`
          : entries.map((entry) => html`<${LogEntry} key=${entry.id} entry=${entry} />`)}
      </div>
    </div>
  `;
}
