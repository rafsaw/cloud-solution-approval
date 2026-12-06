import { describe, expect, it } from "vitest";
import { ConflictError, DomainError, ForbiddenError, NotFoundError, ValidationError } from "./errors";

describe("DomainError", () => {
  it("keeps the code and message and is named after its class", () => {
    const cause = new Error("root cause");
    const error = new DomainError("custom_code", "Shown to the user.", { cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("custom_code");
    expect(error.message).toBe("Shown to the user.");
    expect(error.name).toBe("DomainError");
    expect(error.cause).toBe(cause);
  });
});

describe.each([
  { ErrorClass: ValidationError, code: "validation_failed", defaultMessage: "The submitted data is not valid." },
  { ErrorClass: NotFoundError, code: "not_found", defaultMessage: "The requested item was not found." },
  { ErrorClass: ForbiddenError, code: "forbidden", defaultMessage: "You are not allowed to do this." },
  { ErrorClass: ConflictError, code: "conflict", defaultMessage: "The item was changed in the meantime." },
])("$ErrorClass.name", ({ ErrorClass, code, defaultMessage }) => {
  it("is a DomainError with a stable code and a safe default message", () => {
    const error = new ErrorClass();

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe(code);
    expect(error.message).toBe(defaultMessage);
    expect(error.name).toBe(ErrorClass.name);
  });

  it("accepts a custom message and a cause", () => {
    const cause = new Error("root cause");
    const error = new ErrorClass("Custom message.", { cause });

    expect(error.message).toBe("Custom message.");
    expect(error.cause).toBe(cause);
  });
});
