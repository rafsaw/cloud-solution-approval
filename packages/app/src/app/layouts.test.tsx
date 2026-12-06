import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "font-geist-sans" }),
  Geist_Mono: () => ({ variable: "font-geist-mono" }),
}));

const { default: SiteLayout, metadata: siteMetadata } = await import("./(site)/layout");
const { default: AdminLayout, metadata: adminMetadata } = await import("./(admin)/admin/layout");

// The layouts render the whole document (<html>), so they are rendered to markup and parsed.
function renderDocument(element: ReactElement): Document {
  return new DOMParser().parseFromString(renderToStaticMarkup(element), "text/html");
}

describe("root layouts", () => {
  it.each([
    { name: "public", Layout: SiteLayout, bodyClass: "bg-slate-50" },
    { name: "admin", Layout: AdminLayout, bodyClass: "font-[family-name:var(--font-geist-sans)]" },
  ])("$name layout renders its own document with the fonts and the page", ({ Layout, bodyClass }) => {
    const doc = renderDocument(
      <Layout params={Promise.resolve({})}>
        <main>Page content</main>
      </Layout>,
    );

    expect(doc.documentElement.lang).toBe("en");
    expect(doc.documentElement.className).toContain("font-geist-sans font-geist-mono");
    expect(doc.body.className).toContain(bodyClass);
    expect(doc.body.textContent).toBe("Page content");
  });

  it("sets the page titles", () => {
    expect(siteMetadata.title).toBe("Cloud Solution Approval");
    expect(siteMetadata.description).toBeTruthy();
    expect(adminMetadata.title).toBe("Admin · Cloud Solution Approval");
  });
});
