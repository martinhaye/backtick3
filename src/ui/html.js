// Shared htm binding so every component uses the same `html` tagged-template helper.
import { h } from "preact";
import htm from "htm";

export const html = htm.bind(h);
