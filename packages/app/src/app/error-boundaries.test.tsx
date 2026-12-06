import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import AdminError from "./(admin)/admin/error";
import SiteError from "./(site)/error";
import GlobalError from "./global-error";

const withDigest = Object.assign(new Error("Database unreachable"), { digest: "4242" });

describe.each([
  { name: "public error.tsx", Boundary: SiteError },
  { name: "admin error.tsx", Boundary: AdminError },
])("$name", ({ Boundary }) => {
  it("shows a generic message with the digest as reference and retries on click", () => {
    const retry = vi.fn();
    render(<Boundary error={withDigest} retry={retry} />);

    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeDefined();
    expect(screen.getByText("Reference: 4242")).toBeDefined();
    expect(screen.queryByText(/Database unreachable/)).toBeNull(); // details never reach the user
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it.each([new Error("no digest"), "not an error"])("omits the reference without a digest (%o)", (error) => {
    render(<Boundary error={error} retry={vi.fn()} />);

    expect(screen.queryByText(/Reference:/)).toBeNull();
  });
});

describe("global-error.tsx", () => {
  it("renders its own document with a generic message and the digest", () => {
    const doc = new DOMParser().parseFromString(
      renderToStaticMarkup(<GlobalError error={withDigest} retry={vi.fn()} />),
      "text/html",
    );

    expect(doc.documentElement.lang).toBe("en");
    expect(doc.title).toBe("Error · Cloud Solution Approval");
    expect(doc.body.textContent).toContain("The application could not be loaded");
    expect(doc.body.textContent).toContain("Reference: 4242");
    expect(doc.body.textContent).not.toContain("Database unreachable");
  });

  it("omits the reference without a digest and retries on click", () => {
    const retry = vi.fn();
    // Rendered into a detached document: React may only mount <html> as the root of a document.
    const doc = document.implementation.createHTMLDocument();
    render(<GlobalError error="not an error" retry={retry} />, { container: doc, baseElement: doc.documentElement });

    expect(doc.body.textContent).not.toContain("Reference:");
    const button = doc.querySelector("button");
    expect(button?.textContent).toBe("Try again");
    button?.click(); // native click: Testing Library needs a window, which a detached document lacks
    expect(retry).toHaveBeenCalledOnce();
  });
});
