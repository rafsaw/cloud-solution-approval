import { createContainer, InjectionMode, type AwilixContainer } from "awilix";

export { asClass, asFunction, asValue, Lifetime } from "awilix";
export type { AwilixContainer } from "awilix";

/**
 * Creates an Awilix container with the project-wide defaults:
 * - PROXY injection: dependencies are resolved from a single `cradle` object
 *   passed to constructors/factories (safe with minification).
 * - strict: prevents lifetime leaks (e.g. a singleton depending on a scoped registration).
 */
export function createDiContainer<Cradle extends object>(): AwilixContainer<Cradle> {
  return createContainer<Cradle>({ injectionMode: InjectionMode.PROXY, strict: true });
}
