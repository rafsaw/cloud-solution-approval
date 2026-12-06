import { describe, expect, it } from "vitest";
import { MikroORM, initOrm } from "./orm";
import { Solution, SolutionElement, Vendor } from "./entities";

describe("initOrm", () => {
  it("creates an ORM with the shared configuration, overrides and every entity", async () => {
    // MikroORM 7 connects lazily: no database is needed until the first query.
    const orm = await initOrm({ dbName: "csa_unit_test" });
    try {
      expect(orm).toBeInstanceOf(MikroORM);
      expect(orm.config.get("dbName")).toBe("csa_unit_test");
      const metadata = orm.getMetadata();
      expect(metadata.find(Vendor)).toBeDefined();
      expect(metadata.find(Solution)).toBeDefined();
      expect(metadata.find(SolutionElement)).toBeDefined();
    } finally {
      await orm.close();
    }
  });
});
