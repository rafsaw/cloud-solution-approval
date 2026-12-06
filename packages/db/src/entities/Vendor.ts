import { randomUUID } from "node:crypto";
import { defineEntity, p } from "@mikro-orm/core";
import { Solution } from "./Solution";

const VendorSchema = defineEntity({
  name: "Vendor",
  properties: {
    id: p.uuid().primary().onCreate(() => randomUUID()),
    name: p.string().length(200).unique(),
    contactEmail: p.string().length(320),
    solutions: () => p.oneToMany(Solution).mappedBy("vendor"),
    createdAt: p.datetime().onCreate(() => new Date()),
  },
});

export class Vendor extends VendorSchema.class {}
VendorSchema.setClass(Vendor);
