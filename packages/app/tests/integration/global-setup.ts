import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";
import { screenshotDir } from "./browser";
import { run } from "./process";

declare module "vitest" {
  export interface ProvidedContext {
    /** Origin of the running production build, e.g. `http://127.0.0.1:41234`. */
    baseUrl: string;
    /** Connection URL of the ephemeral PostgreSQL container (migrated and seeded). */
    databaseUrl: string;
  }
}

const repoRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const appDir = fileURLToPath(new URL("../../", import.meta.url));
// Same image as docker-compose.yml, so tests run against the PostgreSQL version used in development.
const POSTGRES_IMAGE = "postgres:17-alpine";

/**
 * One ephemeral environment for the whole integration run: PostgreSQL in a container, migrated and
 * seeded through the MikroORM CLI (the deployment path), and the production build served by `next start`.
 */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  if (!existsSync(`${appDir}.next/BUILD_ID`)) {
    throw new Error("No production build found. Run `npm run build` before `npm run test:integration`.");
  }

  // Only this run's screenshots end up in the CI artifact.
  await rm(screenshotDir, { recursive: true, force: true });
  await mkdir(screenshotDir, { recursive: true });

  const container = await new PostgreSqlContainer(POSTGRES_IMAGE)
    .withDatabase("cloud_solution_approval")
    .withUsername("csa")
    .withPassword("csa")
    .start();
  let server: ChildProcess | undefined;
  try {
    const databaseUrl = container.getConnectionUri();
    const env = { ...process.env, DATABASE_URL: databaseUrl, DB_DEBUG: "false", LOG_LEVEL: "warn" };
    await run("npm", ["run", "db:migrate"], { cwd: repoRoot, env });
    await run("npm", ["run", "db:seed"], { cwd: repoRoot, env });

    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    server = spawn(`${repoRoot}node_modules/.bin/next`, ["start", "--hostname", "127.0.0.1", "--port", String(port)], {
      cwd: appDir,
      env,
      stdio: ["ignore", "inherit", "inherit"],
    });
    await waitUntilServing(baseUrl, server);

    project.provide("baseUrl", baseUrl);
    project.provide("databaseUrl", databaseUrl);
  } catch (error) {
    await stop(server, container);
    throw error;
  }

  return () => stop(server, container);
}

async function stop(server: ChildProcess | undefined, container: StartedPostgreSqlContainer): Promise<void> {
  if (server && server.exitCode === null) {
    const exited = new Promise((resolve) => server.once("exit", resolve));
    server.kill("SIGTERM");
    await exited;
  }
  await container.stop();
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close(() => {
        if (address && typeof address === "object") resolve(address.port);
        else reject(new Error("Could not determine a free port"));
      });
    });
  });
}

async function waitUntilServing(baseUrl: string, server: ChildProcess, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`next start exited with code ${server.exitCode}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`next start did not answer at ${baseUrl} within ${timeoutMs} ms`);
}
