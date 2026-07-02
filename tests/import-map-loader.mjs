import { pathToFileURL } from "node:url";
import { dirname, resolve as pathResolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = pathResolve(dirname(fileURLToPath(import.meta.url)), "..");

/** @type {Record<string, string>} */
const MAP = {
  preact: pathResolve(ROOT, "vendor/preact.module.js"),
  "preact/hooks": pathResolve(ROOT, "vendor/hooks.module.js"),
  htm: pathResolve(ROOT, "vendor/htm.module.js"),
};

/** @param {string} specifier @param {import('node:module').ResolveHookContext} context @param {import('node:module').ResolveHook} next */
export async function resolve(specifier, context, nextResolve) {
  if (MAP[specifier]) {
    return { url: pathToFileURL(MAP[specifier]).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
