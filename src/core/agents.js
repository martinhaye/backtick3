import showrunnerPrompt from "../../data/prompts/showrunner.js";
import writerPrompt from "../../data/prompts/writer.js";
import editorPrompt from "../../data/prompts/editor.js";
import styleGuide from "../../data/style-guide.js";
import { schemaForRole } from "./schemas.js";

/**
 * @param {import('./state.js').SessionState} state
 * @param {'showrunner'|'writer'|'editor'} role
 * @param {string} [instruction]
 */
export function buildMessages(state, role, instruction) {
  const storySoFar = state.beats.map((b) => b.text).join("\n\n");
  const contract = state.contract;
  const draft = state.current.draft;
  const outputs = state.current.agentOutputs;
  const taste = state.current.tasteEvents;

  const shared = [
    `Production Contract:\nPremise: ${contract.premise || "(unset)"}\nBoundaries: ${contract.boundaries || "(unset)"}`,
    storySoFar ? `Accepted beats:\n${storySoFar}` : "No accepted beats yet.",
  ].join("\n\n");

  if (role === "showrunner") {
    return [
      { role: "system", content: showrunnerPrompt },
      {
        role: "user",
        content: [
          shared,
          `Current draft (${draft.wordCount} words):\n${draft.text || "(empty)"}`,
          `Agent outputs this beat:\n${JSON.stringify(outputs, null, 2)}`,
          taste.length ? `Taste events:\n${JSON.stringify(taste, null, 2)}` : "",
          instruction ? `Focus: ${instruction}` : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ];
  }

  if (role === "writer") {
    const editorFeedback = outputs.editor?.status === "revise" ? JSON.stringify(outputs.editor) : "";
    return [
      { role: "system", content: writerPrompt },
      {
        role: "user",
        content: [
          shared,
          editorFeedback ? `Editor feedback:\n${editorFeedback}` : "",
          instruction ? `Showrunner instruction:\n${instruction}` : "",
          draft.text ? `Previous draft (revise):\n${draft.text}` : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ];
  }

  if (role === "editor") {
    return [
      { role: "system", content: `${editorPrompt}\n\nStyle guide:\n${styleGuide}` },
      {
        role: "user",
        content: [
          shared,
          `Draft to edit:\n${draft.text}`,
          instruction ? `Showrunner instruction:\n${instruction}` : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ];
  }

  throw new Error(`Unknown role: ${role}`);
}

/** @param {'showrunner'|'writer'|'editor'} role */
export function getSchema(role) {
  return schemaForRole(role);
}

/** @param {unknown} parsed @param {'showrunner'|'writer'|'editor'} role */
export function validateParsed(parsed, role) {
  const schema = schemaForRole(role);
  if (!parsed || typeof parsed !== "object") return false;
  for (const key of schema.required ?? []) {
    if (!(key in /** @type {object} */ (parsed))) return false;
  }
  if (role === "editor" && /** @type {{status?:string}} */ (parsed).status === "revise") {
    return Array.isArray(/** @type {{issues?:unknown}} */ (parsed).issues);
  }
  if (role === "showrunner") {
    const next = /** @type {{next?:string}} */ (parsed).next;
    return ["writer", "editor", "world", "accept_eligible"].includes(next ?? "");
  }
  if (role === "writer") {
    return typeof /** @type {{text?:unknown}} */ (parsed).text === "string";
  }
  return true;
}

/** @param {string} raw */
export function tryParseJson(raw) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(body);
}
