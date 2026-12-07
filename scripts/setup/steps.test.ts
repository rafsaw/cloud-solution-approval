import { describe, expect, it, vi } from "vitest";
import {
  database,
  dependencies,
  envFile,
  migrations,
  prerequisites,
  runSetup,
  seedData,
  type RunResult,
  type SetupDeps,
  type Step,
} from "./steps.ts";

type Responder = (command: string, args: readonly string[]) => RunResult;

const ok = (stdout = ""): RunResult => ({ status: 0, stdout, stderr: "" });
const fail: RunResult = { status: 1, stdout: "", stderr: "" };

// `as unknown` below: Vitest asymmetric matchers are typed `any`; the cast satisfies no-unsafe rules.

function fakeDeps(overrides: Partial<SetupDeps> & { respond?: Responder } = {}): SetupDeps & {
  lines: string[];
  calls: string[];
} {
  const lines: string[] = [];
  const calls: string[] = [];
  const { respond = () => ok(), ...rest } = overrides;
  return {
    nodeVersion: "22.23.3",
    run: vi.fn((command: string, args: readonly string[]) => {
      calls.push([command, ...args].join(" "));
      return respond(command, args);
    }),
    exists: () => false,
    mtimeMs: () => 0,
    copyFile: vi.fn(),
    write: (line: string) => lines.push(line),
    lines,
    calls,
    ...rest,
  };
}

/** Responds by the first command line that starts with a given prefix. */
function byPrefix(table: Record<string, RunResult>): Responder {
  return (command, args) => {
    const line = [command, ...args].join(" ");
    const key = Object.keys(table).find((prefix) => line.startsWith(prefix));
    return key === undefined ? ok() : (table[key] ?? ok());
  };
}

describe("prerequisites", () => {
  it("reports Node, Docker and Compose versions", () => {
    const deps = fakeDeps({
      respond: byPrefix({ "docker info": ok("28.1.0\n"), "docker compose version": ok("5.6.1\n") }),
    });
    expect(prerequisites.execute(deps)).toEqual({
      status: "done",
      detail: "Node 22.23.3, Docker 28.1.0, Compose 5.6.1",
    });
  });

  it("fails with a hint when the Docker daemon is not reachable", () => {
    const deps = fakeDeps({ respond: byPrefix({ "docker info": fail }) });
    expect(prerequisites.execute(deps)).toMatchObject({
      status: "failed",
      detail: expect.stringContaining("Docker is not running") as unknown,
    });
  });

  it("adds the first line of Docker's own error to the failure detail", () => {
    const denied: RunResult = { status: 1, stdout: "", stderr: "permission denied on docker.sock\nmore\n" };
    const deps = fakeDeps({ respond: byPrefix({ "docker info": denied }) });
    expect(prerequisites.execute(deps)).toMatchObject({
      detail: "Docker is not running (docker info failed: permission denied on docker.sock)",
    });
  });

  it("fails when Docker Compose v2 is missing", () => {
    const deps = fakeDeps({ respond: byPrefix({ "docker compose version": fail }) });
    expect(prerequisites.execute(deps)).toMatchObject({
      status: "failed",
      detail: expect.stringContaining("Docker Compose") as unknown,
    });
  });
});

describe("dependencies", () => {
  it("skips when node_modules is not older than package-lock.json", () => {
    const deps = fakeDeps({
      exists: (path) => path === "node_modules/.package-lock.json",
      mtimeMs: (path) => (path === "package-lock.json" ? 100 : 200),
    });
    expect(dependencies.execute(deps).status).toBe("skipped");
    expect(deps.calls).toEqual([]);
  });

  it("installs when the lockfile changed after the last install", () => {
    const deps = fakeDeps({
      exists: () => true,
      mtimeMs: (path) => (path === "package-lock.json" ? 300 : 200),
    });
    expect(dependencies.execute(deps).status).toBe("done");
    expect(deps.calls).toEqual(["npm install"]);
  });

  it("installs when node_modules is missing and reports a failed install", () => {
    const deps = fakeDeps({ respond: () => fail });
    expect(dependencies.execute(deps).status).toBe("failed");
    expect(deps.calls).toEqual(["npm install"]);
  });
});

describe(".env", () => {
  it("never overwrites an existing .env", () => {
    const deps = fakeDeps({ exists: (path) => path === ".env" });
    expect(envFile.execute(deps)).toEqual({ status: "skipped", detail: "exists, not overwritten" });
    expect(deps.copyFile).not.toHaveBeenCalled();
  });

  it("creates .env from .env.example", () => {
    const deps = fakeDeps();
    expect(envFile.execute(deps).status).toBe("done");
    expect(deps.copyFile).toHaveBeenCalledWith(".env.example", ".env");
  });

  it.each([
    [new Error("EACCES"), "EACCES"],
    ["disk full", "disk full"],
  ])("reports a copy failure (%s)", (thrown, message) => {
    const deps = fakeDeps({
      copyFile: () => {
        throw thrown;
      },
    });
    expect(envFile.execute(deps)).toMatchObject({
      status: "failed",
      detail: expect.stringContaining(message) as unknown,
    });
  });
});

describe("database", () => {
  it("skips when postgres is already running and healthy", () => {
    const deps = fakeDeps({ respond: byPrefix({ "docker compose ps": ok("running healthy\n") }) });
    expect(database.execute(deps).status).toBe("skipped");
    expect(deps.calls).toHaveLength(1);
  });

  it.each([ok("running starting\n"), ok(""), fail])("starts postgres otherwise", (psResult) => {
    const deps = fakeDeps({ respond: byPrefix({ "docker compose ps": psResult }) });
    expect(database.execute(deps).status).toBe("done");
    expect(deps.calls.at(-1)).toBe("docker compose up -d --wait postgres");
  });

  it("explains a port conflict when docker compose up fails", () => {
    const deps = fakeDeps({
      respond: byPrefix({ "docker compose ps": ok(""), "docker compose up": fail }),
    });
    expect(database.execute(deps)).toMatchObject({
      status: "failed",
      hint: expect.stringContaining("POSTGRES_PORT") as unknown,
    });
  });
});

describe("migrations", () => {
  it("skips when MikroORM reports no pending migrations", () => {
    const deps = fakeDeps({
      respond: byPrefix({ "npm run -s migration:pending": ok("No pending migrations\n") }),
    });
    expect(migrations.execute(deps).status).toBe("skipped");
    expect(deps.calls).toEqual(["npm run -s migration:pending -w @csa/db"]);
  });

  it.each([ok("Name\nMigration20261206\n"), fail])("migrates otherwise", (pendingResult) => {
    const deps = fakeDeps({ respond: byPrefix({ "npm run -s migration:pending": pendingResult }) });
    expect(migrations.execute(deps).status).toBe("done");
    expect(deps.calls.at(-1)).toBe("npm run db:migrate");
  });

  it("fails when db:migrate fails", () => {
    const deps = fakeDeps({
      respond: byPrefix({ "npm run -s migration:pending": fail, "npm run db:migrate": fail }),
    });
    expect(migrations.execute(deps).status).toBe("failed");
  });
});

describe("seed data", () => {
  it("skips when vendors already exist", () => {
    const deps = fakeDeps({ respond: byPrefix({ "docker compose exec": ok("2\n") }) });
    expect(seedData.execute(deps).status).toBe("skipped");
    expect(deps.calls).toEqual([
      'docker compose exec -T postgres psql -U csa -d cloud_solution_approval -tAc select count(*) from vendor',
    ]);
  });

  it.each([ok("0\n"), ok("ERROR\n"), fail])("seeds otherwise", (countResult) => {
    const deps = fakeDeps({ respond: byPrefix({ "docker compose exec": countResult }) });
    expect(seedData.execute(deps).status).toBe("done");
    expect(deps.calls.at(-1)).toBe("npm run db:seed");
  });

  it("fails when db:seed fails", () => {
    const deps = fakeDeps({
      respond: byPrefix({ "docker compose exec": fail, "npm run db:seed": fail }),
    });
    expect(seedData.execute(deps).status).toBe("failed");
  });
});

describe("runSetup", () => {
  const step = (name: string, outcome: ReturnType<Step["execute"]>): Step => ({
    name,
    execute: vi.fn(() => outcome),
  });

  it("runs every step, prints one line per step and the next command", () => {
    const deps = fakeDeps();
    const steps = [
      step("first", { status: "done", detail: "did it" }),
      step("second", { status: "skipped", detail: "already there" }),
    ];
    expect(runSetup(deps, steps)).toBe(0);
    expect(deps.lines).toEqual([
      "Cloud Solution Approval — local setup",
      "✔ first          done — did it",
      "– second         skipped — already there",
      "",
      "Setup complete. Next: npm run dev → http://localhost:3000 and http://localhost:3000/admin",
    ]);
  });

  it("stops at the first failure with its hint and exit code 1", () => {
    const deps = fakeDeps();
    const last = step("never", { status: "done", detail: "" });
    const steps = [step("broken", { status: "failed", detail: "boom", hint: "fix it" }), last];
    expect(runSetup(deps, steps)).toBe(1);
    expect(deps.lines.slice(1)).toEqual(["✘ broken         failed — boom", "  → fix it"]);
    expect(last.execute).not.toHaveBeenCalled();
  });

  it("uses the README steps by default, skipping everything already done", () => {
    const deps = fakeDeps({
      exists: () => true,
      mtimeMs: () => 1,
      respond: byPrefix({
        "docker compose ps": ok("running healthy"),
        "npm run -s migration:pending": ok("No pending migrations"),
        "docker compose exec": ok("2"),
      }),
    });
    expect(runSetup(deps)).toBe(0);
    expect(deps.lines.filter((line) => line.includes("skipped"))).toHaveLength(5);
  });
});
