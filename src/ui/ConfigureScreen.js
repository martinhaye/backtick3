import { useState } from "preact/hooks";
import { html } from "./html.js";
import { useBacktick } from "./storeContext.js";
import { loadApiKey, saveApiKey, clearApiKey } from "../core/store.js";
import { createOpenRouterProvider } from "../core/provider/openrouter.js";
import models from "../../data/models.js";

const provider = createOpenRouterProvider();

export function ConfigureScreen() {
  const { state, dispatch, ports } = useBacktick();
  const [apiKey, setApiKey] = useState(() => loadApiKey(ports));
  const [validating, setValidating] = useState(false);
  const [message, setMessage] = useState("");

  async function onValidate() {
    setValidating(true);
    setMessage("");
    saveApiKey(ports, apiKey.trim());
    const result = await provider.validateKey({ httpFetch: ports.httpFetch, apiKey: apiKey.trim() });
    dispatch({
      type: "CONFIG_VALIDATE_RESULT",
      ok: result.ok,
      at: ports.clock.now(),
    });
    setMessage(result.ok ? "Credentials valid." : `Invalid: ${result.error ?? "unknown"}`);
    setValidating(false);
  }

  function onClear() {
    clearApiKey(ports);
    setApiKey("");
    dispatch({ type: "CONFIG_CLEAR" });
    setMessage("Credentials cleared.");
  }

  return html`
    <div class="configure-screen">
      <header class="configure-header">
        <button class="handle-btn" type="button" onClick=${() => dispatch({ type: "SET_SCREEN", screen: "beat" })}>
          ← Beat
        </button>
        <h1 class="configure-title">Configure</h1>
      </header>

      <form class="configure-form" onSubmit=${(e) => e.preventDefault()}>
        <label class="field">
          <span>OpenRouter API key</span>
          <input
            type="password"
            autocomplete="off"
            value=${apiKey}
            onInput=${(e) => setApiKey(e.target.value)}
            placeholder="sk-or-…"
          />
        </label>

        <label class="field">
          <span>Model (all roles)</span>
          <select
            value=${state.config.modelId}
            onChange=${(e) => dispatch({ type: "CONFIG_SET_MODEL", modelId: e.target.value })}
          >
            ${models.map((m) => html`<option value=${m.id}>${m.label}</option>`)}
          </select>
        </label>

        <div class="config-status">
          <span>Status: <strong>${state.config.credStatus}</strong></span>
          ${state.config.lastValidatedAt &&
          html`<span> · validated ${new Date(state.config.lastValidatedAt).toLocaleString()}</span>`}
        </div>

        <div class="configure-actions">
          <button class="bar-btn" type="button" disabled=${validating || !apiKey.trim()} onClick=${onValidate}>
            ${validating ? "Validating…" : "Validate"}
          </button>
          <button class="bar-btn" type="button" onClick=${onClear}>Clear</button>
        </div>

        ${message && html`<p class="configure-message">${message}</p>`}

        <section class="contract-section">
          <h2>Production contract (alpha)</h2>
          <label class="field">
            <span>Premise</span>
            <textarea
              rows="3"
              value=${state.contract.premise}
              onInput=${(e) => dispatch({ type: "CONTRACT_EDIT", patch: { premise: e.target.value } })}
            ></textarea>
          </label>
          <label class="field">
            <span>Boundaries</span>
            <textarea
              rows="2"
              value=${state.contract.boundaries}
              onInput=${(e) => dispatch({ type: "CONTRACT_EDIT", patch: { boundaries: e.target.value } })}
            ></textarea>
          </label>
        </section>
      </form>
    </div>
  `;
}
