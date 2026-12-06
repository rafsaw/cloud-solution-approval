import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ConflictError } from "@csa/core";
import type { Cradle } from "../container";

const logger = { info: vi.fn() };
const cradle = { logger } as unknown as Cradle; // only `logger` is read by the wrapper itself
vi.mock("../container", () => ({ createRequestScope: vi.fn(() => Promise.resolve({ cradle })) }));

const { defineAction } = await import("./define-action");

const schema = z.object({ name: z.string().min(1), tags: z.array(z.string()).optional() });

beforeEach(() => {
  logger.info.mockReset();
});

describe("defineAction", () => {
  it("parses an object input and passes it with the request cradle to the handler", async () => {
    const handler = vi.fn((input: z.output<typeof schema>) => Promise.resolve(input.name.toUpperCase()));
    const action = defineAction({ schema, handler });

    await expect(action(null, { name: "atlas" })).resolves.toEqual({ ok: true, data: "ATLAS" });
    expect(handler).toHaveBeenCalledWith({ name: "atlas" }, { cradle });
  });

  it("parses FormData: repeated fields become arrays and Next.js $ACTION_ fields are dropped", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const action = defineAction({ schema: schema.strict(), handler });
    const formData = new FormData();
    formData.append("name", "Atlas Ledger");
    formData.append("tags", "finance");
    formData.append("tags", "logistics");
    formData.append("$ACTION_ID_abc", "");

    await expect(action(null, formData)).resolves.toEqual({ ok: true, data: undefined });
    expect(handler).toHaveBeenCalledWith({ name: "Atlas Ledger", tags: ["finance", "logistics"] }, { cradle });
  });

  it("cannot be used to alter the prototype through a __proto__ field", async () => {
    const handler = vi.fn((input: Record<string, unknown>) => Promise.resolve(Object.getPrototypeOf(input)));
    const action = defineAction({ schema: z.record(z.string(), z.unknown()), handler });
    const formData = new FormData();
    formData.append("__proto__", "polluted");

    const result = await action(null, formData);

    expect(result).toEqual({ ok: true, data: Object.prototype });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("returns field errors without calling the handler when validation fails", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const action = defineAction({ schema, handler });

    const result = await action(null, { name: "", tags: [1] } as unknown as z.input<typeof schema>);

    expect(result).toEqual({
      ok: false,
      code: "validation_failed",
      message: "Please correct the highlighted fields.",
      fieldErrors: { name: [expect.any(String)], "tags.0": [expect.any(String)] },
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("reports errors without a path under _form", async () => {
    const action = defineAction({ schema: z.string(), handler: () => Promise.resolve() });

    const result = await action(null, 42 as unknown as string);

    expect(result).toMatchObject({ ok: false, fieldErrors: { _form: [expect.any(String)] } });
  });

  it("returns a DomainError as a result and logs it below error level", async () => {
    const action = defineAction({
      schema,
      handler: () => Promise.reject(new ConflictError("Atlas Ledger was changed by someone else.")),
    });

    await expect(action(null, { name: "atlas" })).resolves.toEqual({
      ok: false,
      code: "conflict",
      message: "Atlas Ledger was changed by someone else.",
    });
    expect(logger.info).toHaveBeenCalledWith({ code: "conflict" }, "Action rejected by a domain rule");
  });

  it("lets unexpected errors propagate to the error boundary", async () => {
    const failure = new Error("connection reset");
    const action = defineAction({ schema, handler: () => Promise.reject(failure) });

    await expect(action(null, { name: "atlas" })).rejects.toBe(failure);
    expect(logger.info).not.toHaveBeenCalled();
  });
});
