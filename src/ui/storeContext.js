import { useState, useEffect } from "preact/hooks";

/** @type {import('../core/store.js').ReturnType<typeof import('../core/store.js').createStore> | null} */
let storeRef = null;

/** @param {import('../core/store.js').ReturnType<typeof import('../core/store.js').createStore>} store */
export function setStore(store) {
  storeRef = store;
}

export function useBacktick() {
  if (!storeRef) throw new Error("Store not initialized");
  const [, setTick] = useState(0);
  useEffect(() => storeRef.subscribe(() => setTick((t) => t + 1)), []);
  return { state: storeRef.getState(), dispatch: storeRef.dispatch, ports: storeRef.ports };
}
