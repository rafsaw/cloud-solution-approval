// Shared ESLint config for the library packages (core, db, ui).
// packages/app has its own eslint.config.mjs with the full Next.js rule set.
import { defineConfig, globalIgnores } from "eslint/config";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([...nextTs, globalIgnores(["**/node_modules/**", "**/.next/**"])]);
