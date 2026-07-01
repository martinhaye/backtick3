/** @returns {string} */
export function makeId(ports) {
  if (ports.rng?.randomUUID) {
    return ports.rng.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
