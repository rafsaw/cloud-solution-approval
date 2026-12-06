import "server-only";
import type { z } from "zod";
import { DomainError, type ActionResult } from "@csa/core";
import { createRequestScope, type Cradle } from "../container";

export type ActionContext = { cradle: Cradle };

export type ActionDefinition<Schema extends z.ZodType, T> = {
  /** Input schema from `@csa/core`; the only validation of the input. */
  schema: Schema;
  /** Calls one service method, then revalidates / redirects. No business rules or queries here. */
  handler: (input: z.output<Schema>, context: ActionContext) => Promise<T>;
};

/**
 * The function a `"use server"` file exports. The signature fits `useActionState` directly
 * (`useActionState(action, null)`); from other code call it as `action(null, input)`.
 */
export type ServerAction<Schema extends z.ZodType, T> = (
  previousState: ActionResult<T> | null,
  input: FormData | z.input<Schema>,
) => Promise<ActionResult<T>>;

/**
 * Creates a server action. Every server action is a public HTTP endpoint, so all of them go
 * through this wrapper: request scope → parse input → handler → expected errors as a value.
 * Unexpected errors (and Next.js `redirect()` / `notFound()`) propagate to `error.tsx`.
 *
 * Rejecting a request without a signed-in actor is added here together with authentication
 * (deferred to the auth spec); until then the service method is the place for authorization.
 */
export function defineAction<Schema extends z.ZodType, T = void>(
  definition: ActionDefinition<Schema, T>,
): ServerAction<Schema, T> {
  return async (_previousState, rawInput) => {
    const scope = await createRequestScope();
    const { logger } = scope.cradle;

    const parsed = definition.schema.safeParse(
      rawInput instanceof FormData ? formDataToObject(rawInput) : rawInput,
    );
    if (!parsed.success) {
      return {
        ok: false,
        code: "validation_failed",
        message: "Please correct the highlighted fields.",
        fieldErrors: fieldErrorsOf(parsed.error),
      };
    }

    try {
      const data = await definition.handler(parsed.data, { cradle: scope.cradle });
      return { ok: true, data };
    } catch (error) {
      if (error instanceof DomainError) {
        // Expected outcome, not a fault: never logged at error level.
        logger.info({ code: error.code }, "Action rejected by a domain rule");
        return { ok: false, code: error.code, message: error.message };
      }
      throw error;
    }
  };
}

/** A field sent more than once (e.g. checkboxes) becomes an array; otherwise a single value. */
function formDataToObject(formData: FormData): Record<string, FormDataEntryValue | FormDataEntryValue[]> {
  const keys = [...new Set(formData.keys())]
    // Next.js adds `$ACTION_*` fields to progressively enhanced forms; they are not user input.
    .filter((key) => !key.startsWith("$ACTION_"));
  // `Object.fromEntries` defines own properties, so a field named `__proto__` cannot alter the prototype.
  return Object.fromEntries(
    keys.map((key) => {
      const values = formData.getAll(key);
      return [key, values.length === 1 && values[0] !== undefined ? values[0] : values];
    }),
  );
}

function fieldErrorsOf(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}
