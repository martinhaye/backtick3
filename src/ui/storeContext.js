import { useSyncExternalStore } from "preact/hooks";

/** @type {import('../core/store.js').ReturnType<typeof import('../core/store.js').createStore> | null} */
let storeRef = null;

/** @param {import('../core/store.js').ReturnType<typeof import('../core/store.js').createStore>} store */
export function setStore(store) {
  storeRef = store;
}

export function useBacktick() {
  if (!storeRef) throw new Error("Store not initialized");
  const state = useSyncExternalStore(storeRef.subscribe, storeRef.getState, storeRef.getState);
  return { state, dispatch: storeRef.dispatch, ports: storeRef.ports };
}
