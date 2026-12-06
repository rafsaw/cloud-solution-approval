import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ApprovalStatus, SolutionElementKind, SolutionStage } from "@csa/core";
import { Solution, SolutionElement, Vendor, initOrm, type Loaded, type MikroORM } from "@csa/db";
import { SolutionService, toSolutionSummaryDto } from "./solution-service";

let orm: MikroORM;

beforeAll(async () => {
  orm = await initOrm(); // lazy connection; the query is replaced below
});

afterAll(async () => {
  await orm.close();
});

// Built in memory, so vendor and elements are present — exactly what `populate` guarantees after a query.
function asLoaded(solution: Solution): Loaded<Solution, "vendor" | "elements"> {
  return solution as Loaded<Solution, "vendor" | "elements">;
}

function buildSolutions() {
  const em = orm.em.fork();
  const vendor = em.create(Vendor, { name: "Nimbus Forge Ltd.", contactEmail: "proposals@nimbusforge.example" });
  const atlas = em.create(Solution, {
    name: "Atlas Ledger",
    description: "Invoice reconciliation platform.",
    stage: SolutionStage.Mvp,
    status: ApprovalStatus.Approved,
    vendor,
  });
  const database = em.create(SolutionElement, {
    solution: atlas,
    kind: SolutionElementKind.CloudComponent,
    name: "Managed PostgreSQL",
    version: "16.4",
    status: ApprovalStatus.Approved,
  });
  const role = em.create(SolutionElement, { solution: atlas, kind: SolutionElementKind.TeamRole, name: "Cloud Architect" });
  const harbor = em.create(Solution, { name: "Harbor Gate", stage: SolutionStage.Poc, vendor });
  em.getUnitOfWork().computeChangeSets(); // assigns the generated ids, as a flush would
  return { em, atlas: asLoaded(atlas), harbor: asLoaded(harbor), database, role };
}

describe("toSolutionSummaryDto", () => {
  it("maps a solution with its vendor and elements to a plain DTO", () => {
    const { atlas, database, role } = buildSolutions();

    expect(toSolutionSummaryDto(atlas)).toEqual({
      id: atlas.id,
      name: "Atlas Ledger",
      description: "Invoice reconciliation platform.",
      vendorName: "Nimbus Forge Ltd.",
      stage: "mvp",
      status: "approved",
      elements: [
        { id: database.id, kind: "cloud_component", name: "Managed PostgreSQL", version: "16.4", status: "approved" },
        { id: role.id, kind: "team_role", name: "Cloud Architect", version: null, status: "pending" },
      ],
    });
  });

  it("turns missing optional fields into null and returns no entity references", () => {
    const { harbor } = buildSolutions();
    const dto = toSolutionSummaryDto(harbor);

    expect(dto.description).toBeNull();
    expect(dto.elements).toEqual([]);
    expect(structuredClone(dto)).toEqual(dto); // serializable: safe to pass to client components
  });
});

describe("SolutionService.listSolutions", () => {
  it("loads solutions with vendor and elements in a stable order and returns DTOs", async () => {
    const { em, atlas, harbor } = buildSolutions();
    // `findAll` is generic over the entity; the spy only sees its erased signature, hence the cast.
    const findAll = vi.spyOn(em, "findAll").mockResolvedValue([atlas, harbor] as never);

    const result = await new SolutionService({ em }).listSolutions();

    expect(findAll).toHaveBeenCalledWith(Solution, {
      populate: ["vendor", "elements"],
      orderBy: { name: "asc", elements: { kind: "asc", name: "asc" } },
    });
    expect(result.map((s) => s.name)).toEqual(["Atlas Ledger", "Harbor Gate"]);
    expect(result[0]).toEqual(toSolutionSummaryDto(atlas));
  });
});
