import { describe, expect, it } from "vitest";
import * as core from "./index";

describe("@csa/core public API", () => {
  it("exports the domain vocabulary, errors and DI helpers", () => {
    expect(core).toMatchObject({
      ApprovalStatus: expect.any(Object),
      DomainError: expect.any(Function),
      createDiContainer: expect.any(Function),
      asClass: expect.any(Function),
    });
  });
});
