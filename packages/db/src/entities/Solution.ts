import { randomUUID } from "node:crypto";
import { defineEntity, p } from "@mikro-orm/core";
import { ApprovalStatus, SolutionStage } from "@csa/core";
import { SolutionElement } from "./SolutionElement";
import { Vendor } from "./Vendor";

const SolutionSchema = defineEntity({
  name: "Solution",
  properties: {
    id: p.uuid().primary().onCreate(() => randomUUID()),
    name: p.string().length(200),
    description: p.text().nullable(),
    stage: p.enum(() => SolutionStage).nativeEnumName("solution_stage"),
    status: p.enum(() => ApprovalStatus).nativeEnumName("approval_status").default(ApprovalStatus.Pending),
    vendor: () => p.manyToOne(Vendor).inversedBy("solutions").index(),
    elements: () => p.oneToMany(SolutionElement).mappedBy("solution").orphanRemoval(),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
});

export class Solution extends SolutionSchema.class {}
SolutionSchema.setClass(Solution);
