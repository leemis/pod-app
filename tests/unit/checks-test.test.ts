import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

// checks/test reads `Full tests on:` from docs/spec.md on every run. `--plan` prints what it
// would run and stops, so this test does not start the suite inside itself.

const MESSAGE = "Slow tests skipped on GitHub; they run on this computer before each merge.";
const dirs: string[] = [];

function planWith(fullTestsOn: string) {
  const dir = mkdtempSync(join(tmpdir(), "checks-test-"));
  dirs.push(dir);
  mkdirSync(join(dir, "checks"));
  mkdirSync(join(dir, "docs"));
  copyFileSync("checks/test", join(dir, "checks", "test"));
  writeFileSync(join(dir, "docs", "spec.md"), `Full tests on: ${fullTestsOn}\r\nChosen tier: Simple\n\n# Tech spec\n`);
  return spawnSync("bash", [join(dir, "checks", "test").replaceAll("\\", "/"), "--plan"], { encoding: "utf8" });
}

describe("checks/test", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    while (dirs.length) rmSync(dirs.pop() as string, { recursive: true, force: true });
  });

  it("skips end-to-end tests on GitHub when the spec says this computer, printing the exact message", () => {
    vi.stubEnv("GITHUB_ACTIONS", "true");
    const run = planWith("this computer");
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain(MESSAGE);
    expect(run.stdout).toMatch(/^end-to-end: skip$/m);
  });

  it("runs end-to-end tests on this computer when the spec says this computer", () => {
    vi.stubEnv("GITHUB_ACTIONS", "");
    const run = planWith("this computer");
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).not.toContain(MESSAGE);
    expect(run.stdout).toMatch(/^end-to-end: run$/m);
  });

  it("runs end-to-end tests on GitHub when the spec says GitHub", () => {
    vi.stubEnv("GITHUB_ACTIONS", "true");
    const run = planWith("GitHub");
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).not.toContain(MESSAGE);
    expect(run.stdout).toMatch(/^end-to-end: run$/m);
  });
});
