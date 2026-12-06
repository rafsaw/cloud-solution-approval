import { randomUUID } from "node:crypto";
import { defineEntity, p } from "@mikro-orm/core";
import { ApprovalStatus, SolutionElementKind } from "@csa/core";
import { Solution } from "./Solution";

/** A single element of a solution: cloud component, code repository, environment or team role. */
const SolutionElementSchema = defineEntity({
  name: "SolutionElement",
  properties: {
    id: p.uuid().primary().onCreate(() => randomUUID()),
    solution: () => p.manyToOne(Solution).inversedBy("elements").deleteRule("cascade").index(),
    kind: p.enum(() => SolutionElementKind).nativeEnumName("solution_element_kind"),
    name: p.string().length(200),
    /** Version of a cloud component (e.g. "16.4"); empty for other kinds. */
    version: p.string().length(50).nullable(),
    status: p.enum(() => ApprovalStatus).nativeEnumName("approval_status").default(ApprovalStatus.Pending),
  },
});

export class SolutionElement extends SolutionElementSchema.class {}
SolutionElementSchema.setClass(SolutionElement);
