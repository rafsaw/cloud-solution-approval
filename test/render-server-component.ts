import type { ReactNode } from "react";
import { prerender } from "react-dom/static";

/**
 * Renders a Server Component tree, including async components inside `<Suspense>`, to HTML and mounts it
 * in `document.body` so Testing Library queries work. Testing Library's `render` cannot run async
 * Server Components; `prerender` waits for every Suspense boundary to resolve.
 */
export async function renderServerComponent(tree: ReactNode): Promise<HTMLElement> {
  const { prelude } = await prerender(tree);
  const html = await new Response(prelude).text();
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.replaceChildren(container);
  return container;
}
