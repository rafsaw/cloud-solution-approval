import { z } from "zod";

/** Local-development fallback; matches `docker-compose.yml`. Override with `DATABASE_URL`. */
const DEFAULT_DATABASE_URL = "postgresql://csa:csa@localhost:5432/cloud_solution_approval";

const dbEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).default(DEFAULT_DATABASE_URL),
  DB_POOL_MIN: z.coerce.number().int().min(0).default(0),
  DB_POOL_MAX: z.coerce.number().int().min(1).default(10),
  DB_DEBUG: z.stringbool().default(false),
});

export type DbEnv = z.infer<typeof dbEnvSchema>;

/**
 * Database settings, validated. Together with `packages/app/src/server/env.ts` this is the only
 * place that reads `process.env`. Parsed on call (not at import) because the MikroORM CLI loads
 * the root `.env` only after its config module is imported.
 */
export function readDbEnv(): DbEnv {
  const result = dbEnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid database environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
