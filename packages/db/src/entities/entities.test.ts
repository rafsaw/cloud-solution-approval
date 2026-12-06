import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApprovalStatus, SolutionElementKind, SolutionStage } from "@csa/core";
import { initOrm, type MikroORM } from "../orm";
import { Solution, SolutionElement, Vendor, entities } from "./index";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let orm: MikroORM;

beforeAll(async () => {
  orm = await initOrm(); // lazy connection: nothing below talks to a database
});

afterAll(async () => {
  await orm.close();
});

function createGraph() {
  const em = orm.em.fork();
  const vendor = em.create(Vendor, { name: "Nimbus Forge Ltd.", contactEmail: "proposals@nimbusforge.example" });
  const solution = em.create(Solution, { name: "Atlas Ledger", stage: SolutionStage.Mvp, vendor });
  const element = em.create(SolutionElement, {
    solution,
    kind: SolutionElementKind.CloudComponent,
    name: "Managed PostgreSQL",
  });
  // Runs the `onCreate` hooks exactly as a flush would, without executing SQL.
  em.getUnitOfWork().computeChangeSets();
  return { vendor, solution, element };
}

describe("entities", () => {
  it("lists every entity explicitly (no folder discovery)", () => {
    expect(entities).toEqual([Vendor, Solution, SolutionElement]);
  });

  it("generates UUID primary keys and timestamps in the application", () => {
    const { vendor, solution, element } = createGraph();

    for (const entity of [vendor, solution, element]) expect(entity.id).toMatch(UUID);
    expect(vendor.createdAt).toBeInstanceOf(Date);
    expect(solution.createdAt).toBeInstanceOf(Date);
    expect(solution.updatedAt).toBeInstanceOf(Date);
  });

  it("defaults approval statuses to pending and wires both sides of the relations", () => {
    const { vendor, solution, element } = createGraph();

    expect(solution.status).toBe(ApprovalStatus.Pending);
    expect(element.status).toBe(ApprovalStatus.Pending);
    expect(vendor.solutions.getItems()).toEqual([solution]);
    expect(solution.elements.getItems()).toEqual([element]);
  });

  it("refreshes updatedAt on update", () => {
    const meta = orm.getMetadata().find(Solution);
    const onUpdate = meta?.properties.updatedAt.onUpdate;

    expect(onUpdate).toBeTypeOf("function");
    expect(onUpdate?.(new Solution(), orm.em)).toBeInstanceOf(Date);
  });

  it("maps enums to the native PostgreSQL enum types and indexes the foreign keys", () => {
    const metadata = orm.getMetadata();
    const solution = metadata.find(Solution);
    const element = metadata.find(SolutionElement);

    expect(solution?.properties.stage.nativeEnumName).toBe("solution_stage");
    expect(solution?.properties.status.nativeEnumName).toBe("approval_status");
    expect(solution?.properties.stage.items).toEqual(Object.values(SolutionStage));
    expect(element?.properties.kind.nativeEnumName).toBe("solution_element_kind");
    expect(element?.properties.kind.items).toEqual(Object.values(SolutionElementKind));
    expect(element?.properties.solution.deleteRule).toBe("cascade");
    expect(solution?.properties.vendor.index).toBe(true);
    expect(element?.properties.solution.index).toBe(true);
  });
});
