import "server-only";
import pino, { type Logger } from "pino";
import { env } from "./env";

export type { Logger };

/**
 * The process-wide logger (structured JSON to stdout). Services do not import it: they receive the
 * request-scoped child logger as `logger` from the DI cradle.
 */
export const rootLogger: Logger = pino({ level: env.LOG_LEVEL });
