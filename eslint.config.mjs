// One ESLint config for every workspace. `npm run lint` runs ESLint inside each package; ESLint looks
// the config up from the linted file, so all packages use this file and patterns are relative to the
// repo root.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";
import tseslint from "typescript-eslint";
import { createRequire } from "node:module";

const repoRoot = import.meta.dirname;
// npm nests the resolver inside eslint-config-next, so it must be referenced by path, not by name.
const typescriptResolver = createRequire(import.meta.resolve("eslint-config-next")).resolve(
  "eslint-import-resolver-typescript",
);

/**
 * Client components (files starting with "use client") must not import server code. `server-only`
 * already fails the build for `server/`; this reports it in the editor and also covers `@csa/db`.
 * Type-only imports are allowed: they are erased.
 */
const clientImportRule = {
  meta: {
    type: "problem",
    messages: {
      serverImport:
        'Client components must not import "{{source}}". Pass DTOs as props and call server actions instead.',
    },
    schema: [],
  },
  create(context) {
    const isClientComponent = context.sourceCode.ast.body.some(
      (node) =>
        node.type === "ExpressionStatement" && node.directive === "use client",
    );
    if (!isClientComponent) return {};
    const isServerSource = (source) =>
      source === "@csa/db" ||
      source.startsWith("@csa/db/") ||
      source === "server-only" ||
      /(^@\/server(\/|$))|(^(\.\.?\/)+server(\/|$))/.test(source);
    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") return;
        const source = String(node.source.value);
        if (isServerSource(source)) {
          context.report({ node, messageId: "serverImport", data: { source } });
        }
      },
    };
  },
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
  ]),
  {
    settings: {
      next: { rootDir: `${repoRoot}/packages/app/` },
    },
  },

  // Type-aware rules (spec P10). Each file is checked with the nearest tsconfig.json.
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: repoRoot },
    },
    plugins: { csa: { rules: { "no-server-imports-in-client": clientImportRule } } },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: true },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-console": "error",
      "csa/no-server-imports-in-client": "error",
      // Environment variables are read only in the validated env modules (spec P8).
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message:
            "Read settings from `server/env.ts` (app) or `@csa/db` config, not from process.env.",
        },
      ],
    },
  },
  {
    files: [
      "packages/app/src/server/env.ts",
      "packages/db/src/env.ts",
      // The integration harness passes the container's DATABASE_URL to the CLI and `next start`.
      "packages/app/tests/integration/global-setup.ts",
    ],
    rules: { "no-restricted-properties": "off" },
  },

  // Package and layer boundaries (spec P10 / P14). Mirrors "Dependency direction" in AGENTS.md.
  {
    files: ["packages/*/src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/root-path": repoRoot,
      "boundaries/elements": [
        { type: "core", pattern: "packages/core/src" },
        { type: "db", pattern: "packages/db/src" },
        { type: "ui", pattern: "packages/ui/src" },
        { type: "app-server", pattern: "packages/app/src/server" },
        { type: "app-routes", pattern: "packages/app/src/app" },
        // Files directly in src/ (instrumentation.ts, proxy.ts). Must stay after the two above: first match wins.
        { type: "app-root", pattern: "packages/app/src" },
      ],
      "import/resolver": {
        [typescriptResolver]: {
          alwaysTryTypes: true,
          project: ["packages/*/tsconfig.json"],
        },
      },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            { from: { element: { type: "core" } }, allow: { to: { element: { type: "core" } } } },
            { from: { element: { type: "ui" } }, allow: { to: { element: { type: "ui" } } } },
            {
              from: { element: { type: "db" } },
              allow: { to: { element: { types: ["db", "core"] } } },
            },
            {
              from: { element: { type: "app-server" } },
              allow: { to: { element: { types: ["app-server", "core", "db"] } } },
            },
            {
              // Pages and actions reach data only through services from the request scope.
              from: { element: { type: "app-routes" } },
              allow: { to: { element: { types: ["app-routes", "app-server", "core", "ui"] } } },
            },
            {
              from: { element: { type: "app-root" } },
              allow: { to: { element: { types: ["app-server", "core"] } } },
            },
          ],
        },
      ],
    },
  },

  // Plain JS/MJS files (configs) are not part of any tsconfig project.
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
