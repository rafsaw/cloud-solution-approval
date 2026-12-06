import "server-only";
import type { ApprovalStatus, SolutionElementKind, SolutionStage } from "@csa/core";
import { Solution, type EntityManager, type Loaded } from "@csa/db";

export type SolutionSummaryDto = {
  id: string;
  name: string;
  description: string | null;
  vendorName: string;
  stage: SolutionStage;
  status: ApprovalStatus;
  elements: Array<{
    id: string;
    kind: SolutionElementKind;
    name: string;
    version: string | null;
    status: ApprovalStatus;
  }>;
};

export function toSolutionSummaryDto(
  solution: Loaded<Solution, "vendor" | "elements">,
): SolutionSummaryDto {
  return {
    id: solution.id,
    name: solution.name,
    description: solution.description ?? null,
    vendorName: solution.vendor.name,
    stage: solution.stage,
    status: solution.status,
    elements: solution.elements.getItems().map((element) => ({
      id: element.id,
      kind: element.kind,
      name: element.name,
      version: element.version ?? null,
      status: element.status,
    })),
  };
}

/** Read-side application service for solutions. Registered as SCOPED (one per request). */
export class SolutionService {
  private readonly em: EntityManager;

  constructor({ em }: { em: EntityManager }) {
    this.em = em;
  }

  /** Returns all solutions with vendor and elements. */
  async listSolutions(): Promise<SolutionSummaryDto[]> {
    const solutions = await this.em.findAll(Solution, {
      populate: ["vendor", "elements"],
      orderBy: { name: "asc", elements: { kind: "asc", name: "asc" } },
    });
    return solutions.map(toSolutionSummaryDto);
  }
}
