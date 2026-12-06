import { Migrator } from "@mikro-orm/migrations";
import { SeedManager } from "@mikro-orm/seeder";
import type * as Fs from "node:fs";
import { describe, expect, it, vi } from "vitest";

const existsSync = vi.hoisted(() => vi.fn<(path: string) => boolean>());
vi.mock("node:fs", async (importOriginal) => ({ ...(await importOriginal<typeof Fs>()), existsSync }));

async function loadConfig(hasRootEnv: boolean) {
  vi.resetModules();
  existsSync.mockReturnValue(hasRootEnv);
  const loadEnvFile = vi.spyOn(process, "loadEnvFile").mockImplementation(() => undefined);
  const { default: config } = await import("./mikro-orm.config");
  return { config, loadEnvFile };
}

describe("MikroORM CLI config", () => {
  it("loads the root .env when it exists", async () => {
    const { loadEnvFile } = await loadConfig(true);

    expect(existsSync).toHaveBeenCalledWith(expect.stringMatching(/[/\\]\.env$/));
    expect(loadEnvFile).toHaveBeenCalledWith(existsSync.mock.calls[0]?.[0]);
  });

  it("skips a missing .env and registers the migrator and seeder", async () => {
    const { config, loadEnvFile } = await loadConfig(false);

    expect(loadEnvFile).not.toHaveBeenCalled();
    expect(config.extensions).toEqual([Migrator, SeedManager]);
    expect(config.migrations).toMatchObject({
      path: expect.stringMatching(/packages[/\\]db[/\\]src[/\\]migrations$/),
      glob: "!(*.d|*.test).{js,ts,cjs}",
      transactional: true,
      snapshot: true,
    });
    expect(config.seeder).toMatchObject({
      path: expect.stringMatching(/packages[/\\]db[/\\]src[/\\]seeders$/),
      glob: "!(*.d|*.test).{js,ts}",
      defaultSeeder: "DatabaseSeeder",
    });
  });
});
