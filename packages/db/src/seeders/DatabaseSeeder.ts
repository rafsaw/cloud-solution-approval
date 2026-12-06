import type { EntityManager } from "@mikro-orm/core";
import { Seeder } from "@mikro-orm/seeder";
import { ApprovalStatus, SolutionElementKind, SolutionStage } from "@csa/core";
import { Solution, SolutionElement, Vendor } from "../entities";

/**
 * Development seed data. ALL names (company, vendors, projects) are fictional.
 * Idempotent: does nothing if vendors already exist.
 */
export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    if ((await em.count(Vendor)) > 0) return;

    const nimbus = em.create(Vendor, {
      name: "Nimbus Forge Ltd.",
      contactEmail: "proposals@nimbusforge.example",
    });
    const cirrus = em.create(Vendor, {
      name: "Cirrus Lane Systems",
      contactEmail: "delivery@cirruslane.example",
    });

    const atlas = em.create(Solution, {
      name: "Atlas Ledger",
      description: "Invoice reconciliation platform for the Bluefjord Logistics finance team.",
      stage: SolutionStage.Mvp,
      status: ApprovalStatus.Pending,
      vendor: nimbus,
    });
    const kestrel = em.create(Solution, {
      name: "Kestrel Insights",
      description: "Fleet telemetry dashboards for Bluefjord Logistics operations.",
      stage: SolutionStage.Poc,
      status: ApprovalStatus.Pending,
      vendor: cirrus,
    });
    const harbor = em.create(Solution, {
      name: "Harbor Gate",
      description: "Partner self-service portal for shipment booking.",
      stage: SolutionStage.Production,
      status: ApprovalStatus.Approved,
      vendor: nimbus,
    });

    const elements: Array<[Solution, SolutionElementKind, string, string | null, ApprovalStatus]> = [
      [atlas, SolutionElementKind.CloudComponent, "Managed PostgreSQL", "16.4", ApprovalStatus.Approved],
      [atlas, SolutionElementKind.CloudComponent, "Serverless Functions Runtime", "22", ApprovalStatus.Pending],
      [atlas, SolutionElementKind.Repository, "git.nimbusforge.example/atlas-ledger", null, ApprovalStatus.Approved],
      [atlas, SolutionElementKind.Environment, "staging", null, ApprovalStatus.Approved],
      [atlas, SolutionElementKind.Environment, "production", null, ApprovalStatus.Pending],
      [atlas, SolutionElementKind.TeamRole, "Cloud Architect", null, ApprovalStatus.Pending],
      [kestrel, SolutionElementKind.CloudComponent, "Managed Kubernetes", "1.31", ApprovalStatus.Pending],
      [kestrel, SolutionElementKind.CloudComponent, "Time-series Database", "2.9", ApprovalStatus.Rejected],
      [kestrel, SolutionElementKind.Repository, "git.cirruslane.example/kestrel-insights", null, ApprovalStatus.Pending],
      [kestrel, SolutionElementKind.Environment, "sandbox", null, ApprovalStatus.Pending],
      [kestrel, SolutionElementKind.TeamRole, "Data Engineer", null, ApprovalStatus.Pending],
      [harbor, SolutionElementKind.CloudComponent, "Object Storage", "v2", ApprovalStatus.Approved],
      [harbor, SolutionElementKind.Repository, "git.nimbusforge.example/harbor-gate", null, ApprovalStatus.Approved],
      [harbor, SolutionElementKind.Environment, "production", null, ApprovalStatus.Approved],
      [harbor, SolutionElementKind.TeamRole, "Site Reliability Engineer", null, ApprovalStatus.Approved],
    ];
    for (const [solution, kind, name, version, status] of elements) {
      em.create(SolutionElement, { solution, kind, name, version, status });
    }

    await em.flush();
  }
}
