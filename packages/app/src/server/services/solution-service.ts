import type { ApprovalStatus, SolutionElementKind, SolutionStage } from "@csa/core";
import { Solution, type EntityManager } from "@csa/db";

export type SolutionSummary = {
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

/** Read-side application service for solutions. Registered as SCOPED (one per request). */
export class SolutionService {
  private readonly em: EntityManager;

  constructor({ em }: { em: EntityManager }) {
    this.em = em;
  }

  /** Returns all solutions with vendor and elements, mapped to plain serializable objects. */
  async listSolutions(): Promise<SolutionSummary[]> {
    const solutions = await this.em.findAll(Solution, {
      populate: ["vendor", "elements"],
      orderBy: { name: "asc", elements: { kind: "asc", name: "asc" } },
    });

    return solutions.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description ?? null,
      vendorName: s.vendor.name,
      stage: s.stage,
      status: s.status,
      elements: s.elements.getItems().map((e) => ({
        id: e.id,
        kind: e.kind,
        name: e.name,
        version: e.version ?? null,
        status: e.status,
      })),
    }));
  }
}
