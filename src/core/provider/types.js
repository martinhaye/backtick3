/**
 * @typedef {object} ProviderUsage
 * @property {number} [promptTokens]
 * @property {number} [completionTokens]
 * @property {number} [costUsd]
 */

/**
 * @typedef {object} ChatResult
 * @property {unknown} json
 * @property {ProviderUsage} usage
 * @property {string} raw
 */

/**
 * @typedef {object} ProviderPort
 * @property {(args: { httpFetch: Function, apiKey: string, model: string, messages: object[], schema: object, maxTokens?: number }) => Promise<ChatResult>} chat
 * @property {(args: { httpFetch: Function, apiKey: string }) => Promise<{ ok: boolean, models?: object[], error?: string }>} validateKey
 */

export {};
