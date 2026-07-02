import { describe, it, expect } from "./harness.js";
import {
  findBrokenImports,
  findMissingVendorExports,
  findUnmappedBareImports,
} from "./import-utils.js";

describe("imports", () => {
  it("every relative import resolves to an existing file", () => {
    const broken = findBrokenImports();
    if (broken.length) {
      const detail = broken
        .map((b) => `${b.file}: "${b.specifier}" → ${b.resolved}`)
        .join("\n");
      throw new Error(`Broken imports:\n${detail}`);
    }
    expect(broken.length).toBe(0);
  });

  it("bare imports use only the vendored import-map entries", () => {
    const unknown = findUnmappedBareImports();
    if (unknown.length) {
      const detail = unknown.map((u) => `${u.file}: "${u.specifier}"`).join("\n");
      throw new Error(`Unmapped bare imports:\n${detail}`);
    }
    expect(unknown.length).toBe(0);
  });

  it("vendored modules export every hook/API we import", () => {
    const missing = findMissingVendorExports();
    if (missing.length) {
      const detail = missing
        .map((m) => `${m.file}: import { ${m.importName} } from "${m.specifier}" — not in ${m.vendor}`)
        .join("\n");
      throw new Error(`Missing vendor exports:\n${detail}`);
    }
    expect(missing.length).toBe(0);
  });
});
