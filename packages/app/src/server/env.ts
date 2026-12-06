import "server-only";
import { z } from "zod";

const appEnvSchema = z.object({
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type AppEnv = z.infer<typeof appEnvSchema>;

function parseAppEnv(): AppEnv {
  const result = appEnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid application environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/**
 * Validated application settings. Together with `packages/db/src/env.ts` this is the only place
 * that reads `process.env` (database settings belong to `@csa/db`). Validated at server start by
 * `instrumentation.ts`.
 */
export const env: AppEnv = parseAppEnv();
