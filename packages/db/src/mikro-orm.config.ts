/**
 * MikroORM CLI configuration (auto-discovered at `./src/mikro-orm.config.ts`).
 * Only the CLI loads Migrator/SeedManager — the application runtime does not need them.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Migrator } from "@mikro-orm/migrations";
import { SeedManager } from "@mikro-orm/seeder";
import { createOrmConfig } from "./config";

const rootEnv = fileURLToPath(new URL("../../../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const srcDir = fileURLToPath(new URL(".", import.meta.url));

export default createOrmConfig({
  extensions: [Migrator, SeedManager],
  migrations: {
    path: `${srcDir}migrations`,
    pathTs: `${srcDir}migrations`,
    transactional: true,
    snapshot: true,
  },
  seeder: {
    path: `${srcDir}seeders`,
    pathTs: `${srcDir}seeders`,
    defaultSeeder: "DatabaseSeeder",
  },
});
