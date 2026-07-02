import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** @type {Record<string, string>} */
const IMPORT_MAP = {
  preact: "vendor/preact.module.js",
  "preact/hooks": "vendor/hooks.module.js",
  htm: "vendor/htm.module.js",
};

/** @param {string} dir */
function walkJsFiles(dir) {
  /** @type {string[]} */
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) out.push(...walkJsFiles(path));
    else if (name.endsWith(".js") && !path.includes("/tests/")) out.push(path);
  }
  return out;
}

/** @param {string} filePath */
function moduleFiles(filePath) {
  const files = [
    join(ROOT, "app.js"),
    ...walkJsFiles(join(ROOT, "src")),
    ...walkJsFiles(join(ROOT, "data")),
  ];
  if (filePath) return files.filter((f) => f.endsWith(filePath));
  return files;
}

/** @param {string} source */
function parseImports(source) {
  /** @type {string[]} */
  const specs = [];
  const patterns = [
    /\bimport\s+(?:[^'";]+?\s+from\s+)?["']([^"']+)["']/g,
    /\bexport\s+(?:[^'";]+?\s+from\s+)?["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(source))) specs.push(m[1]);
  }
  return specs;
}

/** @param {string} fromFile @param {string} specifier */
function resolveSpecifier(fromFile, specifier) {
  if (specifier.startsWith("./") || specifier.startsWith("../")) {
    return resolve(dirname(fromFile), specifier);
  }
  if (IMPORT_MAP[specifier]) {
    return resolve(ROOT, IMPORT_MAP[specifier]);
  }
  return null;
}

/** @returns {{ file: string, specifier: string, resolved: string }[]} */
export function findBrokenImports() {
  /** @type {{ file: string, specifier: string, resolved: string }[]} */
  const broken = [];
  for (const file of moduleFiles()) {
    const source = readFileSync(file, "utf8");
    for (const spec of parseImports(source)) {
      const resolved = resolveSpecifier(file, spec);
      if (!resolved) continue; // external / unmapped — checked elsewhere
      if (!existsSync(resolved)) {
        broken.push({ file, specifier: spec, resolved });
      }
    }
  }
  return broken;
}

/** @returns {{ file: string, specifier: string }[]} */
export function findUnmappedBareImports() {
  /** @type {{ file: string, specifier: string }[]} */
  const unknown = [];
  for (const file of moduleFiles()) {
    const source = readFileSync(file, "utf8");
    for (const spec of parseImports(source)) {
      if (spec.startsWith(".") || spec.startsWith("/")) continue;
      if (!IMPORT_MAP[spec] && !spec.startsWith("node:")) {
        unknown.push({ file, specifier: spec });
      }
    }
  }
  return unknown;
}

/** @param {string} vendorPath */
export function parseVendorExportNames(vendorPath) {
  const abs = resolve(ROOT, vendorPath);
  const source = readFileSync(abs, "utf8");
  const names = new Set();
  const exportBlocks = source.matchAll(/export\s*\{([^}]+)\}/g);
  for (const block of exportBlocks) {
    for (const part of block[1].split(",")) {
      const trimmed = part.trim();
      const asMatch = trimmed.match(/\bas\s+([A-Za-z_$][\w$]*)\s*$/);
      if (asMatch) names.add(asMatch[1]);
      else if (/^[A-Za-z_$][\w$]*$/.test(trimmed)) names.add(trimmed);
    }
  }
  if (source.includes("export default")) names.add("default");
  return names;
}

/** @returns {{ file: string, specifier: string, importName: string, vendor: string }[]} */
export function findMissingVendorExports() {
  /** @type {{ file: string, specifier: string, importName: string, vendor: string }[]} */
  const missing = [];
  /** @type {Record<string, Set<string>>} */
  const vendorExports = {};
  for (const [spec, path] of Object.entries(IMPORT_MAP)) {
    vendorExports[spec] = parseVendorExportNames(path);
  }

  for (const file of moduleFiles()) {
    const source = readFileSync(file, "utf8");
    const importRe = /\bimport\s+([^'";]+?)\s+from\s+["']([^"']+)["']/g;
    let m;
    while ((m = importRe.exec(source))) {
      const clause = m[1].trim();
      const spec = m[2];
      if (!IMPORT_MAP[spec]) continue;
      const exports = vendorExports[spec];
      for (const name of parseImportNames(clause)) {
        if (!exports.has(name)) {
          missing.push({ file, specifier: spec, importName: name, vendor: IMPORT_MAP[spec] });
        }
      }
    }
  }
  return missing;
}

/** @param {string} clause */
function parseImportNames(clause) {
  /** @type {string[]} */
  const names = [];
  if (clause.startsWith("default")) {
    names.push("default");
    return names;
  }
  const named = clause.match(/\{([^}]+)\}/);
  if (named) {
    for (const part of named[1].split(",")) {
      const bit = part.trim();
      if (!bit) continue;
      const asSplit = bit.split(/\s+as\s+/);
      names.push((asSplit[1] ?? asSplit[0]).trim());
    }
    return names;
  }
  // default import: import htm from 'htm'
  const parts = clause.split(",");
  if (parts[0] && !parts[0].includes("{")) names.push("default");
  return names;
}

/** @param {string} modulePath relative to ROOT */
export async function importModule(modulePath) {
  const url = pathToFileURL(resolve(ROOT, modulePath)).href;
  return import(url);
}
