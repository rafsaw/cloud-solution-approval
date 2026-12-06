import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// One `.env` for the whole monorepo lives at the repo root (shared with the MikroORM CLI).
const rootEnv = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

// Baseline security headers (Next.js `headers` docs). A strict Content-Security-Policy is a separate,
// later decision: the nonce approach forces every page to render dynamically. HSTS belongs to the
// deployment (TLS termination), which is not decided yet.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
