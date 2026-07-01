import { editorSchema, showrunnerSchema } from "./schemas.js";

/**
 * @param {import('./reducer.js').SessionState} state
 */
export function evaluateGates(state) {
  const { agentOutputs } = state.current;
  const gates = {
    editor: "pending",
    world: "n/a",
    spark: "n/a",
    showrunnerEligible: false,
  };

  if (agentOutputs.editor) {
    gates.editor = agentOutputs.editor.status === "pass" ? "pass" : "fail";
  }

  if (agentOutputs.showrunner?.next === "accept_eligible") {
    gates.showrunnerEligible = true;
  }

  return gates;
}

/** @param {import('./reducer.js').SessionState['current']['gates']} gates */
export function isAcceptEligible(gates) {
  const required = ["editor", "world", "spark"];
  return (
    gates.showrunnerEligible &&
    required.every((key) => gates[key] === "pass" || gates[key] === "n/a")
  );
}

/** @param {unknown} output */
export function validateEditorOutput(output) {
  return validateAgainst(editorSchema, output);
}

/** @param {unknown} output */
export function validateShowrunnerOutput(output) {
  return validateAgainst(showrunnerSchema, output);
}

/** @param {object} schema @param {unknown} value */
function validateAgainst(schema, value) {
  if (!value || typeof value !== "object") return false;
  if (schema.required) {
    for (const key of schema.required) {
      if (!(key in /** @type {object} */ (value))) return false;
    }
  }
  return true;
}
