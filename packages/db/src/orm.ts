import { MikroORM, type Options } from "@mikro-orm/postgresql";
import { createOrmConfig } from "./config";

export type { EntityManager } from "@mikro-orm/postgresql";
export type { Loaded } from "@mikro-orm/core";
export { MikroORM };

/** Initializes a MikroORM instance (and its connection pool) with the shared configuration. */
export function initOrm(overrides: Partial<Options> = {}): Promise<MikroORM> {
  return MikroORM.init(createOrmConfig(overrides));
}
