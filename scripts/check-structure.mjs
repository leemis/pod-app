// Structure checks from rules/nextjs.md that ESLint cannot make (rules 6, 11 and 13).
// Lists files with git, so a file .gitignore ignores never fails it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);

const problems = [];
const SCHEMA = "lib/db/schema.ts";
const SERVER_ONLY = /^\s*import\s+["']server-only["'];?/;

function firstStatement(path) {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return null; // listed by git but deleted from the working tree
  }
  return text.replace(/^﻿/, "").replace(/^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*/, "");
}

for (const path of files) {
  // Rule 6
  if (/^lib\/(songs|db|services)\/.+\.(ts|tsx|mts|js|mjs)$/.test(path)) {
    const head = firstStatement(path);
    if (head !== null) {
      if (path === SCHEMA) {
        if (/["']server-only["']/.test(head)) {
          problems.push(`rule 6: ${path} must not import 'server-only' (drizzle-kit loads it outside Next.js)`);
        }
      } else if (!SERVER_ONLY.test(head)) {
        problems.push(`rule 6: ${path} must start with import 'server-only'`);
      }
    }
  }
  // Rule 11
  if (/^(app|components|lib|scripts)\//.test(path) && /[A-Z]/.test(path)) {
    problems.push(`rule 11: ${path} has an upper-case letter; use lower case joined by hyphens`);
  }
  // Rule 13
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(path) && !path.startsWith("tests/")) {
    problems.push(`rule 13: ${path} is a test file outside tests/`);
  }
}

if (problems.length > 0) {
  process.stderr.write(`check-structure failed:\n${problems.map((p) => `  ${p}`).join("\n")}\n`);
  process.exit(1);
}
