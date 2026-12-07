import { fileURLToPath } from "node:url";
import { runSetup } from "./steps.ts";
import { createSystem } from "./system.ts";

/** Entry point called by `scripts/setup.mjs`; returns the process exit code. */
export function main(): number {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  return runSetup(createSystem(root, process.platform, process.versions.node));
}
