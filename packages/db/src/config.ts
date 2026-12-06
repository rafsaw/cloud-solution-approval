import { defineConfig, type Options } from "@mikro-orm/postgresql";
import { entities } from "./entities";

/** Local-development fallback; matches `docker-compose.yml`. Override with `DATABASE_URL`. */
const DEFAULT_DATABASE_URL = "postgresql://csa:csa@localhost:5432/cloud_solution_approval";

/**
 * Base MikroORM configuration shared by the application runtime and the CLI.
 * Connection pooling is configured via `DB_POOL_MIN` / `DB_POOL_MAX`.
 */
export function createOrmConfig(overrides: Partial<Options> = {}): Options {
  const env = process.env;
  return defineConfig({
    clientUrl: env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
    entities,
    pool: {
      min: Number(env.DB_POOL_MIN ?? 0),
      max: Number(env.DB_POOL_MAX ?? 10),
      idleTimeoutMillis: 30_000,
    },
    debug: env.DB_DEBUG === "true",
    ...overrides,
  });
}
