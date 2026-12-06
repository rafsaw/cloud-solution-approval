import "server-only";
import { asClass, asValue, createDiContainer, type AwilixContainer } from "@csa/core";
import { initOrm, type EntityManager, type MikroORM } from "@csa/db";
import { SolutionService } from "./services/solution-service";

/** Everything resolvable from the DI container. */
export type Cradle = {
  orm: MikroORM;
  /** Request-scoped EntityManager fork (own identity map per request). */
  em: EntityManager;
  solutionService: SolutionService;
};

type AppContainer = AwilixContainer<Cradle>;

// Cached on globalThis so dev-mode HMR does not open a new connection pool on every reload.
const globalForDi = globalThis as unknown as { __csaContainer?: Promise<AppContainer> };

async function buildContainer(): Promise<AppContainer> {
  const orm = await initOrm();
  const container = createDiContainer<Cradle>();
  container.register({
    orm: asValue(orm),
    solutionService: asClass(SolutionService).scoped(),
  });
  return container;
}

/** The application (root) container — composition root of the app. */
export function getContainer(): Promise<AppContainer> {
  globalForDi.__csaContainer ??= buildContainer().catch((error) => {
    globalForDi.__csaContainer = undefined; // allow retry, e.g. after the DB comes up
    throw error;
  });
  return globalForDi.__csaContainer;
}

/**
 * Creates a per-request scope with a fresh `em` fork. Use one scope per request /
 * server component tree: `const { solutionService } = (await createRequestScope()).cradle;`
 */
export async function createRequestScope(): Promise<AppContainer> {
  const container = await getContainer();
  const scope = container.createScope();
  scope.register({ em: asValue(container.cradle.orm.em.fork()) });
  return scope;
}
