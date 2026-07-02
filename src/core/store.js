import { reducer, createInitialState, SESSION_VERSION } from "./reducer.js";
import { API_KEY_STORAGE, SESSION_KEY } from "./ports.js";

/**
 * @param {import('./ports.js').Ports} ports
 * @param {{ initialState?: import('./state.js').SessionState }} [options]
 */
export function createStore(ports, options = {}) {
  let state = options.initialState ?? loadSession(ports) ?? createInitialState();
  const listeners = new Set();
  /** @type {ReturnType<typeof setTimeout> | null} */
  let persistTimer = null;

  function getState() {
    return state;
  }

  function dispatch(intent) {
    const enriched = { ...intent, ports };
    state = reducer(state, enriched);
    notify();
    schedulePersist();
    return intent;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function notify() {
    for (const listener of listeners) {
      listener();
    }
  }

  function schedulePersist() {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => persistSession(ports, state), 120);
  }

  return { getState, dispatch, subscribe, ports };
}

/** @param {import('./ports.js').Ports} ports */
function loadSession(ports) {
  try {
    const raw = ports.storage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.version !== SESSION_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** @param {import('./ports.js').Ports} ports @param {import('./state.js').SessionState} state */
function persistSession(ports, state) {
  try {
    ports.storage.setItem(SESSION_KEY, JSON.stringify(state));
  } catch {
    // persistence is best-effort for the prototype
  }
}

/** @param {import('./ports.js').Ports} ports */
export function loadApiKey(ports) {
  return ports.storage.getItem(API_KEY_STORAGE) ?? "";
}

/** @param {import('./ports.js').Ports} ports @param {string} key */
export function saveApiKey(ports, key) {
  if (key) {
    ports.storage.setItem(API_KEY_STORAGE, key);
  } else {
    ports.storage.removeItem(API_KEY_STORAGE);
  }
}

/** @param {import('./ports.js').Ports} ports */
export function clearApiKey(ports) {
  ports.storage.removeItem(API_KEY_STORAGE);
}
