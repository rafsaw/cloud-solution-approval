import { describe, expect, it, vi } from "vitest";
import { createOrmConfig } from "./config";
import { entities } from "./entities";

describe("createOrmConfig", () => {
  it("builds the PostgreSQL configuration from the validated environment", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://csa:csa@db.example:5432/csa_test");
    vi.stubEnv("DB_POOL_MIN", "1");
    vi.stubEnv("DB_POOL_MAX", "5");
    vi.stubEnv("DB_DEBUG", "true");

    const config = createOrmConfig();

    expect(config).toMatchObject({
      clientUrl: "postgresql://csa:csa@db.example:5432/csa_test",
      entities,
      pool: { min: 1, max: 5, idleTimeoutMillis: 30_000 },
      debug: true,
    });
    expect(config.driver).toBeDefined();
  });

  it("lets callers override single options", () => {
    vi.stubEnv("DB_DEBUG", "true");

    expect(createOrmConfig({ debug: false }).debug).toBe(false);
  });
});
