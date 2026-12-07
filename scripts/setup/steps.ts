/**
 * `npm run setup` — the README "Getting Started" steps as an idempotent sequence.
 * All I/O comes in through `SetupDeps`, so every skip/run/fail branch is unit-testable
 * without Docker or a database (spec `.ai/specs/implemented/2026-12-06-local-setup-installer.md`).
 */

export type RunResult = { status: number; stdout: string; stderr: string };

export type SetupDeps = {
  nodeVersion: string;
  /** Runs a command from the repo root. `capture` pipes stdout; otherwise output goes to the terminal. */
  run: (command: string, args: readonly string[], options?: { capture?: boolean }) => RunResult;
  exists: (path: string) => boolean;
  mtimeMs: (path: string) => number;
  /** Copies a file and fails if the target already exists (never overwrites). */
  copyFile: (from: string, to: string) => void;
  write: (line: string) => void;
};

export type StepOutcome =
  | { status: "done" | "skipped"; detail: string }
  | { status: "failed"; detail: string; hint: string };

export type Step = { name: string; execute: (deps: SetupDeps) => StepOutcome };

// Same values as the `postgres` service in docker-compose.yml; keep them in sync.
const composeService = "postgres";
const dbUser = "csa";
const dbName = "cloud_solution_approval";
// MikroORM table of the `Vendor` entity (snake_case default).
const vendorTable = "vendor";

const capture = { capture: true } as const;

function failed(detail: string, hint: string): StepOutcome {
  return { status: "failed", detail, hint };
}

/** First line of a captured stderr, so the user sees the tool's own reason (e.g. docker.sock permission denied). */
function reason(result: RunResult): string {
  const firstLine = result.stderr.trim().split("\n", 1).join("");
  return firstLine === "" ? "" : `: ${firstLine}`;
}

export const prerequisites: Step = {
  name: "prerequisites",
  execute: ({ nodeVersion, run }) => {
    const docker = run("docker", ["info", "--format", "{{.ServerVersion}}"], capture);
    if (docker.status !== 0) {
      return failed(
        `Docker is not running (docker info failed${reason(docker)})`,
        "Install Docker, or start Docker Desktop / the docker service, then re-run npm run setup.",
      );
    }
    const compose = run("docker", ["compose", "version", "--short"], capture);
    if (compose.status !== 0) {
      return failed(
        `Docker Compose v2 is not available (docker compose version failed${reason(compose)})`,
        "Install the Docker Compose plugin, then re-run npm run setup.",
      );
    }
    return {
      status: "done",
      detail: `Node ${nodeVersion}, Docker ${docker.stdout.trim()}, Compose ${compose.stdout.trim()}`,
    };
  },
};

export const dependencies: Step = {
  name: "dependencies",
  execute: ({ run, exists, mtimeMs }) => {
    // Timestamps, not hashes: a checkout that rewrites an identical lockfile only costs one extra
    // `npm install`, which is a fast no-op. Accepted to keep the check dependency-free.
    const installed = "node_modules/.package-lock.json";
    if (exists(installed) && mtimeMs(installed) >= mtimeMs("package-lock.json")) {
      return { status: "skipped", detail: "node_modules up to date" };
    }
    if (run("npm", ["install"]).status !== 0) {
      return failed(
        "npm install failed",
        "Check the npm output above (network, registry access), then re-run npm run setup.",
      );
    }
    return { status: "done", detail: "npm install" };
  },
};

export const envFile: Step = {
  name: ".env",
  execute: ({ exists, copyFile }) => {
    if (exists(".env")) {
      return { status: "skipped", detail: "exists, not overwritten" };
    }
    try {
      copyFile(".env.example", ".env");
    } catch (error) {
      return failed(
        `could not create .env (${error instanceof Error ? error.message : String(error)})`,
        "Copy .env.example to .env by hand, then re-run npm run setup.",
      );
    }
    return { status: "done", detail: "created from .env.example" };
  },
};

export const database: Step = {
  name: "database",
  execute: ({ run }) => {
    const state = run(
      "docker",
      ["compose", "ps", composeService, "--format", "{{.State}} {{.Health}}"],
      capture,
    );
    if (state.status === 0 && state.stdout.trim() === "running healthy") {
      return { status: "skipped", detail: "postgres running, healthy" };
    }
    if (run("docker", ["compose", "up", "-d", "--wait", composeService]).status !== 0) {
      return failed(
        "could not start PostgreSQL (docker compose up failed)",
        "If port 5432 is taken, stop the other server, or set POSTGRES_PORT and the matching port in DATABASE_URL in .env.",
      );
    }
    return { status: "done", detail: "postgres started" };
  },
};

export const migrations: Step = {
  name: "migrations",
  execute: ({ run }) => {
    const pending = run("npm", ["run", "-s", "migration:pending", "-w", "@csa/db"], capture);
    // If the CLI wording ever changes, we fall through to `db:migrate`, which is a no-op when nothing is pending.
    if (pending.status === 0 && pending.stdout.includes("No pending migrations")) {
      return { status: "skipped", detail: "no pending migrations" };
    }
    if (run("npm", ["run", "db:migrate"]).status !== 0) {
      return failed(
        "npm run db:migrate failed",
        "See the MikroORM output above; check DATABASE_URL in .env and the migration, then re-run npm run setup.",
      );
    }
    return { status: "done", detail: "migrations applied" };
  },
};

export const seedData: Step = {
  name: "seed data",
  execute: ({ run }) => {
    const count = run(
      "docker",
      ["compose", "exec", "-T", composeService, "psql", "-U", dbUser, "-d", dbName, "-tAc", `select count(*) from ${vendorTable}`],
      capture,
    );
    // Any doubt (query failed, table missing, other database in .env) → run the seeder; it is idempotent.
    if (count.status === 0 && Number(count.stdout.trim()) > 0) {
      return { status: "skipped", detail: "vendors already present" };
    }
    if (run("npm", ["run", "db:seed"]).status !== 0) {
      return failed(
        "npm run db:seed failed",
        "See the MikroORM output above, then re-run npm run setup.",
      );
    }
    return { status: "done", detail: "fictional example data loaded" };
  },
};

export const setupSteps: readonly Step[] = [
  prerequisites,
  dependencies,
  envFile,
  database,
  migrations,
  seedData,
];

const symbols = { done: "✔", skipped: "–", failed: "✘" } as const;

export function formatOutcome(name: string, outcome: StepOutcome): string {
  return `${symbols[outcome.status]} ${name.padEnd(15)}${outcome.status} — ${outcome.detail}`;
}

/** Runs the steps in order and stops at the first failure. Returns the process exit code. */
export function runSetup(deps: SetupDeps, steps: readonly Step[] = setupSteps): number {
  deps.write("Cloud Solution Approval — local setup");
  for (const step of steps) {
    const outcome = step.execute(deps);
    deps.write(formatOutcome(step.name, outcome));
    if (outcome.status === "failed") {
      deps.write(`  → ${outcome.hint}`);
      return 1;
    }
  }
  deps.write("");
  deps.write("Setup complete. Next: npm run dev → http://localhost:3000 and http://localhost:3000/admin");
  return 0;
}
