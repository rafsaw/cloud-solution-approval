import { spawnSync, type SpawnSyncOptionsWithStringEncoding } from "node:child_process";
import { constants, copyFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import type { SetupDeps } from "./steps.ts";

/** Real I/O for `runSetup`: every path is relative to the repository root. */
export function createSystem(root: string, platform: NodeJS.Platform, nodeVersion: string): SetupDeps {
  return {
    nodeVersion,
    run: (command, args, options = {}) => {
      const spawnOptions: SpawnSyncOptionsWithStringEncoding = {
        cwd: root,
        encoding: "utf8",
        stdio: options.capture === true ? ["ignore", "pipe", "pipe"] : "inherit",
      };
      // npm is `npm.cmd` on Windows, which only resolves through a shell. The installer passes only
      // fixed arguments, so one command string is safe and avoids Node's DEP0190 (args + shell) warning.
      const result =
        platform === "win32" && command === "npm"
          ? spawnSync([command, ...args].join(" "), { ...spawnOptions, shell: true })
          : spawnSync(command, args, spawnOptions);
      // `status` is null when the process could not start (e.g. docker not installed) or was killed.
      return { status: result.status ?? 1, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
    },
    exists: (path) => existsSync(join(root, path)),
    mtimeMs: (path) => statSync(join(root, path)).mtimeMs,
    copyFile: (from, to) => copyFileSync(join(root, from), join(root, to), constants.COPYFILE_EXCL),
    write: (line) => {
      process.stdout.write(`${line}\n`);
    },
  };
}
