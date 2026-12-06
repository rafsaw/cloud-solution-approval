import type { SolutionSummaryDto } from "../packages/app/src/server/services/solution-service";

/** Fictional solutions as returned by `SolutionService.listSolutions` (AGENTS.md: fictional data only). */
export const solutionFixtures: SolutionSummaryDto[] = [
  {
    id: "a1",
    name: "Atlas Ledger",
    description: "Invoice reconciliation platform for the Bluefjord Logistics finance team.",
    vendorName: "Nimbus Forge Ltd.",
    stage: "mvp",
    status: "pending",
    elements: [
      { id: "e1", kind: "cloud_component", name: "Managed PostgreSQL", version: "16.4", status: "approved" },
      { id: "e2", kind: "team_role", name: "Cloud Architect", version: null, status: "pending" },
    ],
  },
  {
    id: "a2",
    name: "Kestrel Insights",
    description: null,
    vendorName: "Cirrus Lane Systems",
    stage: "poc",
    status: "rejected",
    elements: [{ id: "e3", kind: "repository", name: "git.cirruslane.example/kestrel", version: null, status: "rejected" }],
  },
];
