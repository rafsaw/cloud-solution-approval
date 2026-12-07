import type * as fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

// `as never` below: fakes carry only the fields `createSystem` reads from spawnSync/statSync results.

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));
vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof fs>();
  return { ...actual, copyFileSync: vi.fn(), existsSync: vi.fn(), statSync: vi.fn() };
});

const { spawnSync } = await import("node:child_process");
const { constants, copyFileSync, existsSync, statSync } = await import("node:fs");
const { createSystem } = await import("./system.ts");

const root = "/repo";

describe("createSystem", () => {
  beforeEach(() => {
    vi.mocked(spawnSync).mockReset();
  });

  it("passes through the Node version", () => {
    expect(createSystem(root, "linux", "22.23.3").nodeVersion).toBe("22.23.3");
  });

  it("captures stdout from the repo root when asked", () => {
    vi.mocked(spawnSync).mockReturnValue({ status: 0, stdout: "28.1.0\n", stderr: "warn\n" } as never);
    const result = createSystem(root, "linux", "22").run("docker", ["info"], { capture: true });
    expect(result).toEqual({ status: 0, stdout: "28.1.0\n", stderr: "warn\n" });
    expect(spawnSync).toHaveBeenCalledWith("docker", ["info"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  });

  it("streams output to the terminal by default", () => {
    vi.mocked(spawnSync).mockReturnValue({ status: 0, stdout: null, stderr: null } as never);
    expect(createSystem(root, "linux", "22").run("npm", ["install"])).toEqual({
      status: 0,
      stdout: "",
      stderr: "",
    });
    expect(spawnSync).toHaveBeenCalledWith("npm", ["install"], expect.objectContaining({ stdio: "inherit" }));
  });

  it("treats a process that could not start as a failure", () => {
    vi.mocked(spawnSync).mockReturnValue({ status: null, stdout: "" } as never);
    expect(createSystem(root, "linux", "22").run("docker", ["info"]).status).toBe(1);
  });

  it("on Windows runs npm as one shell command string (npm.cmd, no DEP0190 warning)", () => {
    vi.mocked(spawnSync).mockReturnValue({ status: 0, stdout: "" } as never);
    createSystem(root, "win32", "22").run("npm", ["run", "db:migrate"]);
    expect(spawnSync).toHaveBeenCalledWith(
      "npm run db:migrate",
      expect.objectContaining({ shell: true, stdio: "inherit" }),
    );
  });

  it("on Windows runs other commands without a shell", () => {
    vi.mocked(spawnSync).mockReturnValue({ status: 0, stdout: "" } as never);
    createSystem(root, "win32", "22").run("docker", ["info"]);
    expect(spawnSync).toHaveBeenCalledWith("docker", ["info"], expect.not.objectContaining({ shell: true }));
  });

  it("resolves file checks against the repo root", () => {
    vi.mocked(existsSync).mockReturnValue(true);
    vi.mocked(statSync).mockReturnValue({ mtimeMs: 42 } as never);
    const system = createSystem(root, "linux", "22");
    expect(system.exists(".env")).toBe(true);
    expect(existsSync).toHaveBeenCalledWith("/repo/.env");
    expect(system.mtimeMs("package-lock.json")).toBe(42);
    expect(statSync).toHaveBeenCalledWith("/repo/package-lock.json");
  });

  it("copies without overwriting an existing file", () => {
    createSystem(root, "linux", "22").copyFile(".env.example", ".env");
    expect(copyFileSync).toHaveBeenCalledWith("/repo/.env.example", "/repo/.env", constants.COPYFILE_EXCL);
  });

  it("writes one line to stdout", () => {
    const write = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    createSystem(root, "linux", "22").write("hello");
    expect(write).toHaveBeenCalledWith("hello\n");
  });
});
