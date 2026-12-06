import { describe, expect, it } from "vitest";
import * as db from "./index";

describe("@csa/db public API", () => {
  it("exports the entities, the config factory and the ORM initializer", () => {
    expect(db).toMatchObject({
      Solution: expect.any(Function),
      entities: expect.any(Array),
      createOrmConfig: expect.any(Function),
      initOrm: expect.any(Function),
      MikroORM: expect.any(Function),
    });
  });
});
