import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// One `.env` for the whole monorepo lives at the repo root (shared with the MikroORM CLI).
const rootEnv = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // MikroORM loads drivers dynamically — keep it out of the server bundle.
  // (@mikro-orm/core is already on Next's built-in list; the rest must be added.)
  serverExternalPackages: [
    "@mikro-orm/core",
    "@mikro-orm/sql",
    "@mikro-orm/postgresql",
    "@mikro-orm/migrations",
    "@mikro-orm/seeder",
  ],
  turbopack: {
    // Monorepo root, so Turbopack can resolve hoisted node_modules and workspace packages.
    root: fileURLToPath(new URL("../..", import.meta.url)),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
