import { tryParseJson, validateParsed } from "../agents.js";

const BASE = "https://openrouter.ai/api/v1";

/**
 * @returns {import('./types.js').ProviderPort}
 */
export function createOpenRouterProvider() {
  return {
    chat: chatCompletion,
    validateKey,
  };
}

/** @param {object} args */
async function chatCompletion({ httpFetch, apiKey, model, messages, schema, maxTokens = 1200 }) {
  const body = {
    model,
    messages,
    max_tokens: maxTokens,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "agent_output",
        strict: true,
        schema,
      },
    },
  };

  const res = await httpFetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenRouter chat failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content ?? "";
  let json;
  try {
    json = tryParseJson(raw);
  } catch {
    json = null;
  }
  if (!json) {
    json = await repairJson({ httpFetch, apiKey, model, raw, schema });
  }

  const usage = normalizeUsage(data.usage);
  return { json, usage, raw };
}

/** @param {object} args */
async function repairJson({ httpFetch, apiKey, model, raw, schema }) {
  const res = await httpFetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: `Return only valid JSON matching this schema:\n${JSON.stringify(schema)}\n\nBroken output:\n${raw}`,
        },
      ],
      max_tokens: 800,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new Error("JSON repair failed");
  const data = await res.json();
  const fixed = data?.choices?.[0]?.message?.content ?? "";
  return tryParseJson(fixed);
}

/** @param {object} args */
async function validateKey({ httpFetch, apiKey }) {
  try {
    const res = await httpFetch(`${BASE}/models`, { headers: headers(apiKey) });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return { ok: true, models: data.data ?? data.models ?? [] };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/** @param {string} apiKey */
function headers(apiKey) {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "HTTP-Referer": "https://github.io/backtick",
    "X-Title": "Backtick v3",
  };
}

/** @param {object} [usage] */
function normalizeUsage(usage) {
  if (!usage) return {};
  return {
    promptTokens: usage.prompt_tokens ?? usage.promptTokens ?? 0,
    completionTokens: usage.completion_tokens ?? usage.completionTokens ?? 0,
    costUsd: usage.cost ?? usage.total_cost ?? usage.costUsd ?? 0,
  };
}

/** @param {unknown} json @param {'showrunner'|'writer'|'editor'} role */
export function assertValidAgentJson(json, role) {
  if (!validateParsed(json, role)) {
    throw new Error(`Invalid ${role} JSON shape`);
  }
  return json;
}
