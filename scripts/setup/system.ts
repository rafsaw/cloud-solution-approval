import { spawnSync } from "node:child_process";
import { constants, copyFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import type { SetupDeps } from "./steps.ts";

/** Real I/O for `runSetup`: every path is relative to the repository root. */
export function createSystem(root: string, platform: NodeJS.Platform, nodeVersion: string): SetupDeps {
  return {
    nodeVersion,
    run: (command, args, options = {}) => {
      const result = spawnSync(command, args, {
        cwd: root,
        encoding: "utf8",
        stdio: options.capture === true ? ["ignore", "pipe", "pipe"] : "inherit",
        // npm is `npm.cmd` on Windows, which only resolves through a shell.
        shell: platform === "win32" && command === "npm",
      });
      // `status` is null when the process could not start (e.g. docker not installed) or was killed.
      return { status: result.status ?? 1, stdout: result.stdout ?? "" };
    },
    exists: (path) => existsSync(join(root, path)),
    mtimeMs: (path) => statSync(join(root, path)).mtimeMs,
    copyFile: (from, to) => copyFileSync(join(root, from), join(root, to), constants.COPYFILE_EXCL),
    write: (line) => {
      process.stdout.write(`${line}\n`);
    },
  };
}
