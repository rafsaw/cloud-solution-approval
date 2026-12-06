import { defineConfig, type Options } from "@mikro-orm/postgresql";
import { entities } from "./entities";
import { readDbEnv } from "./env";

/**
 * Base MikroORM configuration shared by the application runtime and the CLI.
 * Connection pooling is configured via `DB_POOL_MIN` / `DB_POOL_MAX`.
 */
export function createOrmConfig(overrides: Partial<Options> = {}): Options {
  const env = readDbEnv();
  return defineConfig({
    clientUrl: env.DATABASE_URL,
    entities,
    pool: {
      min: env.DB_POOL_MIN,
      max: env.DB_POOL_MAX,
      idleTimeoutMillis: 30_000,
    },
    debug: env.DB_DEBUG,
    ...overrides,
  });
}
