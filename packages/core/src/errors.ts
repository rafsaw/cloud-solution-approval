/**
 * Expected, domain-level errors. The message is shown to the user, so it must never contain
 * internal details. `code` is stable and may be relied on by callers (e.g. in `ActionResult`).
 * Anything else that is thrown is treated as unexpected: logged, never shown.
 */
export class DomainError extends Error {
  readonly code: string;

  constructor(code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
    this.code = code;
  }
}

export class ValidationError extends DomainError {
  constructor(message = "The submitted data is not valid.", options?: ErrorOptions) {
    super("validation_failed", message, options);
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "The requested item was not found.", options?: ErrorOptions) {
    super("not_found", message, options);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "You are not allowed to do this.", options?: ErrorOptions) {
    super("forbidden", message, options);
  }
}

export class ConflictError extends DomainError {
  constructor(message = "The item was changed in the meantime.", options?: ErrorOptions) {
    super("conflict", message, options);
  }
}
