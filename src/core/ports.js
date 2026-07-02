/** @typedef {{ now: () => number }} ClockPort */
/** @typedef {{ getItem: (k: string) => string | null, setItem: (k: string, v: string) => void, removeItem: (k: string) => void }} StoragePort */
/** @typedef {(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>} HttpFetchPort */
/** @typedef {{ randomUUID?: () => string }} RngPort */

/**
 * @typedef {object} Ports
 * @property {StoragePort} storage
 * @property {HttpFetchPort} httpFetch
 * @property {ClockPort} clock
 * @property {RngPort} [rng]
 */

export const SESSION_KEY = "backtick.v3.session";
export const API_KEY_STORAGE = "backtick.v3.apikey";

/** @returns {Ports} */
export function createBrowserPorts() {
  return {
    storage: window.localStorage,
    httpFetch: (...args) => fetch(...args),
    clock: { now: () => Date.now() },
    rng: globalThis.crypto,
  };
}

/** @returns {Ports} */
export function createMemoryPorts(overrides = {}) {
  const map = new Map();
  return {
    storage: {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => {
        map.set(k, v);
      },
      removeItem: (k) => {
        map.delete(k);
      },
    },
    httpFetch: overrides.httpFetch ?? (async () => {
      throw new Error("httpFetch not configured");
    }),
    clock: overrides.clock ?? { now: () => 1_700_000_000_000 },
    rng: overrides.rng ?? { randomUUID: () => "test-uuid" },
  };
}
