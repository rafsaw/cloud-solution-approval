/**
 * Result of every server action (created with `defineAction` in `@csa/app`). Expected failures are
 * returned as values; unexpected errors are thrown and reach the nearest `error.tsx`.
 * Lives in `core` so client components can type `useActionState` without importing server code.
 */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fieldErrors?: Record<string, string[]> };
