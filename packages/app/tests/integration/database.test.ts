import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { ApprovalStatus, SolutionElementKind, SolutionStage } from "@csa/core";
import { Solution, SolutionElement, Vendor, initOrm, type MikroORM } from "@csa/db";
import { DatabaseSeeder } from "../../../db/src/seeders/DatabaseSeeder";
import { SolutionService } from "../../src/server/services/solution-service";

let orm: MikroORM;

beforeAll(async () => {
  orm = await initOrm({ clientUrl: inject("databaseUrl") });
});

afterAll(async () => {
  await orm.close();
});

describe("SolutionService against PostgreSQL", () => {
  it("returns every seeded solution, sorted by name, with elements sorted by kind and name", async () => {
    const solutions = await new SolutionService({ em: orm.em.fork() }).listSolutions();

    expect(solutions.map((s) => s.name)).toEqual(["Atlas Ledger", "Harbor Gate", "Kestrel Insights"]);
    const atlas = solutions[0];
    expect(atlas?.vendorName).toBe("Nimbus Forge Ltd.");
    // Native enum order: cloud_component, repository, environment, team_role.
    expect(atlas?.elements.map((e) => `${e.kind}:${e.name}`)).toEqual([
      "cloud_component:Managed PostgreSQL",
      "cloud_component:Serverless Functions Runtime",
      "repository:git.nimbusforge.example/atlas-ledger",
      "environment:production",
      "environment:staging",
      "team_role:Cloud Architect",
    ]);
  });
});

describe("DatabaseSeeder", () => {
  it("is idempotent", async () => {
    const em = orm.em.fork();

    await new DatabaseSeeder().run(em);

    expect(await em.count(Vendor)).toBe(2);
    expect(await em.count(Solution)).toBe(3);
    expect(await em.count(SolutionElement)).toBe(15);
  });
});

describe("database constraints", () => {
  it("rejects a second vendor with the same name", async () => {
    const em = orm.em.fork();
    em.create(Vendor, { name: "Nimbus Forge Ltd.", contactEmail: "other@nimbusforge.example" });

    await expect(em.flush()).rejects.toThrow(/vendor_name_unique/);
  });

  it("deletes a solution's elements together with the solution", async () => {
    const em = orm.em.fork();
    const vendor = em.create(Vendor, { name: "Osprey Cloudworks", contactEmail: "bids@osprey.example" });
    const solution = em.create(Solution, { name: "Tern Archive", stage: SolutionStage.Poc, vendor });
    em.create(SolutionElement, { solution, kind: SolutionElementKind.Environment, name: "sandbox" });
    await em.flush();

    await em.nativeDelete(Solution, { id: solution.id });

    expect(await em.fork().count(SolutionElement, { solution: solution.id })).toBe(0);
    expect(solution.status).toBe(ApprovalStatus.Pending); // database default applied on insert
    await em.fork().nativeDelete(Vendor, { id: vendor.id });
  });
});
