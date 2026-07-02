import { html } from "../html.js";

/**
 * @param {object} props
 * @param {string} props.label
 * @param {'pending'|'pass'|'fail'|'na'} props.status
 * @param {() => void} [props.onClick]
 */
export function Chip({ label, status, onClick }) {
  const mod = status === "pass" ? "chip--pass" : status === "fail" ? "chip--fail" : status === "na" ? "chip--na" : "chip--pending";
  if (onClick) {
    return html`
      <button class="chip ${mod}" type="button" onClick=${onClick}>${label}</button>
    `;
  }
  return html`<span class="chip ${mod}">${label}</span>`;
}
