/**
 * Domain vocabulary shared by every package. Framework-agnostic: no Next.js, React or ORM imports.
 */

/** Lifecycle stage of a vendor-proposed cloud solution. */
export const SolutionStage = {
  Poc: "poc",
  Mvp: "mvp",
  Production: "production",
} as const;
export type SolutionStage = (typeof SolutionStage)[keyof typeof SolutionStage];

/** Approval state of a solution or of a single solution element. */
export const ApprovalStatus = {
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

/** Kind of element a vendor submits as part of a solution. */
export const SolutionElementKind = {
  CloudComponent: "cloud_component",
  Repository: "repository",
  Environment: "environment",
  TeamRole: "team_role",
} as const;
export type SolutionElementKind = (typeof SolutionElementKind)[keyof typeof SolutionElementKind];

export const solutionStageLabels: Record<SolutionStage, string> = {
  poc: "POC",
  mvp: "MVP",
  production: "Production",
};

export const approvalStatusLabels: Record<ApprovalStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export const solutionElementKindLabels: Record<SolutionElementKind, string> = {
  cloud_component: "Cloud component",
  repository: "Code repository",
  environment: "Environment",
  team_role: "Team role",
};
