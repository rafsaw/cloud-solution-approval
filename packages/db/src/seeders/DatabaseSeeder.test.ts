import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ApprovalStatus } from "@csa/core";
import { Solution, SolutionElement, Vendor } from "../entities";
import { initOrm, type MikroORM } from "../orm";
import { DatabaseSeeder } from "./DatabaseSeeder";

let orm: MikroORM;

beforeAll(async () => {
  orm = await initOrm(); // lazy connection; the database calls below are replaced
});

afterAll(async () => {
  await orm.close();
});

function forkWithFakeDatabase(existingVendors: number) {
  const em = orm.em.fork();
  vi.spyOn(em, "count").mockResolvedValue(existingVendors);
  const flush = vi.spyOn(em, "flush").mockResolvedValue();
  return { em, flush };
}

describe("DatabaseSeeder", () => {
  it("creates the fictional vendors, solutions and elements in one flush", async () => {
    const { em, flush } = forkWithFakeDatabase(0);

    await new DatabaseSeeder().run(em);

    const persisted = [...em.getUnitOfWork().getPersistStack()];
    const vendors = persisted.filter((e) => e instanceof Vendor);
    const solutions = persisted.filter((e) => e instanceof Solution);
    const elements = persisted.filter((e) => e instanceof SolutionElement);
    expect(vendors.map((v) => v.name)).toEqual(["Nimbus Forge Ltd.", "Cirrus Lane Systems"]);
    expect(solutions.map((s) => s.name)).toEqual(["Atlas Ledger", "Kestrel Insights", "Harbor Gate"]);
    expect(elements).toHaveLength(15);
    for (const element of elements) expect(solutions).toContain(element.solution);
    for (const vendor of vendors) expect(vendor.contactEmail).toMatch(/\.example$/);
    expect(solutions.find((s) => s.name === "Harbor Gate")?.status).toBe(ApprovalStatus.Approved);
    expect(flush).toHaveBeenCalledOnce();
  });

  it("is idempotent: does nothing when vendors already exist", async () => {
    const { em, flush } = forkWithFakeDatabase(2);

    await new DatabaseSeeder().run(em);

    expect(em.getUnitOfWork().getPersistStack().size).toBe(0);
    expect(flush).not.toHaveBeenCalled();
  });
});
