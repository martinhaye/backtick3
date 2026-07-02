/** Minimal zero-dep test runner for Node and browser. */

const suites = [];
/** @type {{ name: string, fn: Function }[]} */
let currentTests = [];
let currentDescribe = "";

export function describe(name, fn) {
  const prevDescribe = currentDescribe;
  const prevTests = currentTests;
  currentDescribe = prevDescribe ? `${prevDescribe} > ${name}` : name;
  currentTests = [];
  fn();
  suites.push({ name: currentDescribe, tests: currentTests });
  currentDescribe = prevDescribe;
  currentTests = prevTests;
}

export function it(name, fn) {
  currentTests.push({ name, fn });
}

export function expect(actual) {
  return {
    toBe(expected) {
      if (actual !== expected) {
        throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
      }
    },
    toEqual(expected) {
      const a = JSON.stringify(actual);
      const b = JSON.stringify(expected);
      if (a !== b) throw new Error(`Expected ${b}, got ${a}`);
    },
    toBeTruthy() {
      if (!actual) throw new Error(`Expected truthy, got ${actual}`);
    },
    toBeFalsy() {
      if (actual) throw new Error(`Expected falsy, got ${actual}`);
    },
    toContain(item) {
      if (!actual?.includes?.(item)) {
        throw new Error(`Expected ${JSON.stringify(actual)} to contain ${JSON.stringify(item)}`);
      }
    },
  };
}

export async function run() {
  let passed = 0;
  let failed = 0;
  for (const suite of suites) {
    console.log(`\n${suite.name}`);
    for (const test of suite.tests) {
      try {
        await test.fn();
        passed++;
        console.log(`  ✓ ${test.name}`);
      } catch (err) {
        failed++;
        console.error(`  ✗ ${test.name}`);
        console.error(`    ${err.message}`);
      }
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
