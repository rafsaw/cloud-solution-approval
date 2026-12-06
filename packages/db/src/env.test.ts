import { describe, expect, it, vi } from "vitest";
import { readDbEnv } from "./env";

function stubDbEnv(values: Partial<Record<"DATABASE_URL" | "DB_POOL_MIN" | "DB_POOL_MAX" | "DB_DEBUG", string>>): void {
  for (const key of ["DATABASE_URL", "DB_POOL_MIN", "DB_POOL_MAX", "DB_DEBUG"] as const) {
    vi.stubEnv(key, values[key]);
  }
}

describe("readDbEnv", () => {
  it("falls back to the local docker-compose database", () => {
    stubDbEnv({});

    expect(readDbEnv()).toEqual({
      DATABASE_URL: "postgresql://csa:csa@localhost:5432/cloud_solution_approval",
      DB_POOL_MIN: 0,
      DB_POOL_MAX: 10,
      DB_DEBUG: false,
    });
  });

  it("parses and coerces the configured values", () => {
    stubDbEnv({
      DATABASE_URL: "postgres://app:secret@db.example:6543/csa",
      DB_POOL_MIN: "2",
      DB_POOL_MAX: "20",
      DB_DEBUG: "true",
    });

    expect(readDbEnv()).toEqual({
      DATABASE_URL: "postgres://app:secret@db.example:6543/csa",
      DB_POOL_MIN: 2,
      DB_POOL_MAX: 20,
      DB_DEBUG: true,
    });
  });

  it.each([
    { DATABASE_URL: "mysql://csa@localhost/csa" },
    { DB_POOL_MAX: "0" },
    { DB_POOL_MIN: "-1" },
    { DB_DEBUG: "maybe" },
  ])("rejects an invalid environment %o", (values) => {
    stubDbEnv(values);

    expect(() => readDbEnv()).toThrow(/Invalid database environment/);
  });
});
