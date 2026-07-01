import { makeId } from "./ids.js";

/**
 * @param {import('./ports.js').Ports} ports
 * @param {object} entry
 * @param {import('./ports.js').Ports} ports
 */
export function makeRoomEntry(ports, entry) {
  return {
    id: makeId(ports),
    ts: ports.clock.now(),
    ...entry,
  };
}
