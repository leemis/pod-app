import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

// What `bash checks/lint` runs (npm run lint): ESLint and scripts/check-structure.mjs.
// Each case puts one breaking file in front of the tool and expects the rule to be named.

const probes: string[] = [];

function probe(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  probes.push(path);
}

function eslintOn(filename: string, text: string) {
  return spawnSync(
    process.execPath,
    ["node_modules/eslint/bin/eslint.js", "--stdin", "--stdin-filename", filename],
    { input: text, encoding: "utf8" },
  );
}

function checkStructure() {
  return spawnSync(process.execPath, ["scripts/check-structure.mjs"], { encoding: "utf8" });
}

describe("lint", () => {
  afterEach(() => {
    while (probes.length) rmSync(probes.pop() as string, { force: true });
  });

  it("passes check-structure on the project as it is", () => {
    const run = checkStructure();
    expect(run.status, run.stderr).toBe(0);
  });

  it("fails a file in lib/songs/ without import 'server-only' (rule 6)", () => {
    probe("lib/songs/zz-lint-probe.ts", "export const probe = 1;\n");
    const run = checkStructure();
    expect(run.status).not.toBe(0);
    expect(run.stderr).toMatch(/rule 6/i);
    expect(run.stderr).toContain("lib/songs/zz-lint-probe.ts");
  });

  it("fails lib/db/schema.ts when it imports server-only (rule 6)", () => {
    const schema = "lib/db/schema.ts";
    const original = readFileSync(schema, "utf8");
    try {
      writeFileSync(schema, `import 'server-only';\n${original}`);
      const run = checkStructure();
      expect(run.status).not.toBe(0);
      expect(run.stderr).toMatch(/rule 6/i);
      expect(run.stderr).toContain(schema);
    } finally {
      writeFileSync(schema, original);
    }
  });

  it("fails an upper-case file name (rule 11)", () => {
    probe("lib/shared/ZzLintProbe.ts", "export const probe = 1;\n");
    const run = checkStructure();
    expect(run.status).not.toBe(0);
    expect(run.stderr).toMatch(/rule 11/i);
    expect(run.stderr).toContain("lib/shared/ZzLintProbe.ts");
  });

  it("fails a test file outside tests/ (rule 13)", () => {
    probe("lib/shared/zz-lint-probe.test.ts", "export const probe = 1;\n");
    const run = checkStructure();
    expect(run.status).not.toBe(0);
    expect(run.stderr).toMatch(/rule 13/i);
  });

  it("fails a console.log outside lib/log.ts (no-console)", () => {
    const run = eslintOn("lib/shared/zz-lint-probe.ts", "console.log('x');\nexport const probe = 1;\n");
    expect(run.status).toBe(1);
    expect(run.stdout).toContain("no-console");
  });

  it("allows console in lib/log.ts", () => {
    const run = eslintOn("lib/log.ts", "console.log('x');\nexport const probe = 1;\n");
    expect(run.status, run.stdout).toBe(0);
  });

  it("fails a style prop (react/forbid-dom-props)", () => {
    const run = eslintOn(
      "app/zz-lint-probe.tsx",
      "export default function Probe() {\n  return <div style={{ color: 'red' }} />;\n}\n",
    );
    expect(run.status).toBe(1);
    expect(run.stdout).toContain("react/forbid-dom-props");
  });

  it("fails process.env outside lib/config.ts (rule 8)", () => {
    const run = eslintOn("lib/shared/zz-lint-probe.ts", "export const probe = process.env.X;\n");
    expect(run.status).toBe(1);
    expect(run.stdout).toContain("no-restricted-properties");
  });

  it("fails app/ importing lib/db (rule 2)", () => {
    const run = eslintOn("app/zz-lint-probe.ts", "import { getPool } from '@/lib/db/client';\nexport const probe = getPool;\n");
    expect(run.status).toBe(1);
    expect(run.stdout).toMatch(/Rule 2/);
  });

  it("fails a 'use cache' directive (rule 18)", () => {
    const run = eslintOn("lib/shared/zz-lint-probe.ts", "'use cache';\nexport const probe = 1;\n");
    expect(run.status).toBe(1);
    expect(run.stdout).toMatch(/Rule 18/);
  });
});
