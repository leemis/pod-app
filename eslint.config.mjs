import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Rules are numbered as in rules/nextjs.md; each message names its rule.

const group = (names, message) => ({ group: names, message });

// Packages, by the only folder allowed to import them.
const DB_PACKAGES = group(
  ["drizzle-orm", "drizzle-orm/*", "pg", "pg/*"],
  "Rule 3: drizzle-orm and pg are imported only in lib/db/ and drizzle.config.ts.",
);
const SERVICE_PACKAGES = group(
  [
    "@anthropic-ai/sdk",
    "@anthropic-ai/sdk/*",
    "@elevenlabs/elevenlabs-js",
    "@elevenlabs/elevenlabs-js/*",
    "@vercel/blob",
    "@vercel/blob/*",
  ],
  "Rule 4: outside-service SDKs are imported only in lib/services/.",
);
const DOCUMENT_PACKAGES = group(
  ["pdfjs-dist", "pdfjs-dist/*", "mammoth", "mammoth/*"],
  "Rule 5: pdfjs-dist and mammoth are imported only in lib/documents/.",
);

// Project folders.
const paths = (folder) => [`@/${folder}`, `@/${folder}/*`, `**/${folder}`, `**/${folder}/*`];
const relative = (name) => [`../${name}`, `../${name}/*`];
const LIB_DB = (rule) => group([...paths("lib/db"), ...relative("db")], `Rule ${rule}: this folder does not import lib/db.`);
const LIB_SERVICES = (rule) =>
  group([...paths("lib/services"), ...relative("services")], `Rule ${rule}: this folder does not import lib/services.`);
const LIB_SONGS = group([...paths("lib/songs"), ...relative("songs")], "Rule 7: this folder does not import lib/songs.");
const LIB_CONFIG = group(["@/lib/config", "**/lib/config", "../config"], "Rule 7: this folder does not import lib/config.");
const LIB_DOCUMENTS = group(
  [...paths("lib/documents"), ...relative("documents")],
  "Rule 5: this folder does not import lib/documents.",
);
const APP_OR_COMPONENTS = group(
  ["@/app", "@/app/*", "@/components", "@/components/*", "**/app/*", "**/components/*"],
  "Rule 2: nothing in lib/ imports from app/ or components/.",
);

const restrict = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

const ALL = ["**/*.{ts,tsx,mts,mjs,js}"];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".tmp/**", "playwright-report/**", "test-results/**"]),

  // Rules 2, 3, 4, 5, 7: one complete list per folder (a later block replaces an earlier one).
  restrict(ALL, [DB_PACKAGES, SERVICE_PACKAGES, DOCUMENT_PACKAGES]),
  restrict(["app/**"], [DB_PACKAGES, SERVICE_PACKAGES, DOCUMENT_PACKAGES, LIB_DB(2), LIB_SERVICES(2)]),
  restrict(["app/api/**"], [DB_PACKAGES, SERVICE_PACKAGES, DOCUMENT_PACKAGES, LIB_DB(2), LIB_SERVICES(2), LIB_DOCUMENTS]),
  restrict(["components/**"], [
    DB_PACKAGES,
    SERVICE_PACKAGES,
    DOCUMENT_PACKAGES,
    LIB_DB(2),
    LIB_SERVICES(2),
    LIB_SONGS,
    LIB_CONFIG,
  ]),
  restrict(["lib/**"], [DB_PACKAGES, SERVICE_PACKAGES, DOCUMENT_PACKAGES, APP_OR_COMPONENTS]),
  restrict(["lib/shared/**"], [
    DB_PACKAGES,
    SERVICE_PACKAGES,
    DOCUMENT_PACKAGES,
    APP_OR_COMPONENTS,
    LIB_DB(7),
    LIB_SERVICES(7),
    LIB_SONGS,
    LIB_CONFIG,
  ]),
  restrict(["lib/documents/**"], [
    DB_PACKAGES,
    SERVICE_PACKAGES,
    APP_OR_COMPONENTS,
    LIB_DB(7),
    LIB_SERVICES(7),
    LIB_SONGS,
    LIB_CONFIG,
  ]),
  restrict(["lib/songs/**"], [DB_PACKAGES, SERVICE_PACKAGES, DOCUMENT_PACKAGES, APP_OR_COMPONENTS, LIB_DOCUMENTS]),
  restrict(["lib/db/**", "drizzle.config.ts"], [SERVICE_PACKAGES, DOCUMENT_PACKAGES, APP_OR_COMPONENTS, LIB_DOCUMENTS]),
  restrict(["lib/services/**"], [DB_PACKAGES, DOCUMENT_PACKAGES, APP_OR_COMPONENTS, LIB_DOCUMENTS]),

  {
    rules: {
      // Rule 8
      "no-restricted-properties": [
        "error",
        { object: "process", property: "env", message: "Rule 8: read process.env in lib/config.ts only." },
      ],
      // Rule 9
      "no-console": "error",
      // Rules 18 and 34
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExpressionStatement[directive=/^use cache/]",
          message: "Rule 18: no 'use cache' directive.",
        },
        {
          selector: "JSXAttribute[name.name='data-theme']",
          message: "Rule 34: no data-theme attribute; dark mode follows the device.",
        },
      ],
      // Rule 33
      "react/forbid-dom-props": ["error", { forbid: ["style"] }],
      // Rule 35
      "react/no-danger": "error",
    },
  },
  {
    files: ["lib/config.ts", "drizzle.config.ts", "playwright.config.ts", "vitest.config.mts"],
    rules: { "no-restricted-properties": "off" },
  },
  { files: ["lib/log.ts"], rules: { "no-console": "off" } },
  { files: ["components/progress-bar.tsx"], rules: { "react/forbid-dom-props": "off" } },
]);
