import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Db from "@csa/db";
import type { MikroORM } from "@csa/db";
import { SolutionService } from "./services/solution-service";

vi.mock("./env", () => ({ env: { LOG_LEVEL: "silent" } }));
vi.mock("@csa/db", async (importOriginal) => ({
  ...(await importOriginal<typeof Db>()),
  initOrm: vi.fn(),
}));

const { initOrm } = vi.mocked(await import("@csa/db"));
const { createRequestScope, getContainer } = await import("./container");
const { rootLogger } = await import("./logger");

let orm: MikroORM;

beforeAll(async () => {
  const actual = await vi.importActual<typeof Db>("@csa/db");
  orm = await actual.initOrm(); // lazy connection: no database needed
});

afterAll(async () => {
  await orm.close();
});

beforeEach(() => {
  Reflect.deleteProperty(globalThis, "__csaContainer");
  initOrm.mockReset();
  initOrm.mockResolvedValue(orm);
});

describe("getContainer", () => {
  it("builds the root container once and caches it on globalThis", async () => {
    const container = await getContainer();

    expect(await getContainer()).toBe(container);
    expect(initOrm).toHaveBeenCalledOnce();
    expect(container.cradle.orm).toBe(orm);
    expect(container.cradle.logger).toBe(rootLogger);
  });

  it("forgets a failed initialization so the next call retries", async () => {
    initOrm.mockRejectedValueOnce(new Error("database is down"));

    await expect(getContainer()).rejects.toThrow("database is down");
    await expect(getContainer()).resolves.toBeDefined();
    expect(initOrm).toHaveBeenCalledTimes(2);
  });
});

describe("createRequestScope", () => {
  it("gives every request its own em fork, child logger and scoped services", async () => {
    const first = (await createRequestScope()).cradle;
    const second = (await createRequestScope()).cradle;

    expect(first.em).not.toBe(orm.em);
    expect(first.em).not.toBe(second.em);
    expect(first.logger.bindings()).toEqual({ requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) });
    expect(first.logger.bindings()).not.toEqual(second.logger.bindings());
    expect(first.solutionService).toBeInstanceOf(SolutionService);
    expect(first.solutionService).toBe(first.solutionService);
    expect(first.solutionService).not.toBe(second.solutionService);
  });
});
