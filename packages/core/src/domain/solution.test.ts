import { describe, expect, it } from "vitest";
import {
  ApprovalStatus,
  SolutionElementKind,
  SolutionStage,
  approvalStatusLabels,
  solutionElementKindLabels,
  solutionStageLabels,
} from "./solution";

describe("domain vocabulary", () => {
  it.each([
    { name: "SolutionStage", values: SolutionStage, labels: solutionStageLabels },
    { name: "ApprovalStatus", values: ApprovalStatus, labels: approvalStatusLabels },
    { name: "SolutionElementKind", values: SolutionElementKind, labels: solutionElementKindLabels },
  ])("$name has exactly one non-empty label per value", ({ values, labels }) => {
    expect(Object.keys(labels).sort()).toEqual(Object.values(values).sort());
    for (const label of Object.values(labels)) expect(label).not.toBe("");
  });

  it("uses the values stored in the database enums", () => {
    expect(Object.values(SolutionStage)).toEqual(["poc", "mvp", "production"]);
    expect(Object.values(ApprovalStatus)).toEqual(["pending", "approved", "rejected"]);
    expect(Object.values(SolutionElementKind)).toEqual([
      "cloud_component",
      "repository",
      "environment",
      "team_role",
    ]);
  });
});
