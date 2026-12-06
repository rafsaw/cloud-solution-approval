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
// The CLI loads every matching file in these folders; colocated unit tests must not be run as code.
const notDeclarationOrTest = "!(*.d|*.test)";

export default createOrmConfig({
  extensions: [Migrator, SeedManager],
  migrations: {
    path: `${srcDir}migrations`,
    pathTs: `${srcDir}migrations`,
    glob: `${notDeclarationOrTest}.{js,ts,cjs}`,
    transactional: true,
    snapshot: true,
  },
  seeder: {
    path: `${srcDir}seeders`,
    pathTs: `${srcDir}seeders`,
    glob: `${notDeclarationOrTest}.{js,ts}`,
    defaultSeeder: "DatabaseSeeder",
  },
});
