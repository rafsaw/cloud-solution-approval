import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge, badgeVariants } from "./badge";

describe("Badge", () => {
  it("renders a span with the default variant", () => {
    render(<Badge>Pending</Badge>);

    const badge = screen.getByText("Pending");
    expect(badge.tagName).toBe("SPAN");
    expect(badge).toHaveProperty("dataset.slot", "badge");
    expect(badge.dataset.variant).toBe("default");
    expect(badge.className).toBe(badgeVariants());
  });

  it("applies the variant and merges extra classes", () => {
    render(
      <Badge variant="destructive" className="ml-2">
        Rejected
      </Badge>,
    );

    const badge = screen.getByText("Rejected");
    expect(badge.dataset.variant).toBe("destructive");
    expect(badge.className).toContain("bg-destructive");
    expect(badge.className).toContain("ml-2");
  });

  it("renders its child element instead of a span with asChild", () => {
    render(
      <Badge asChild variant="outline">
        <a href="/admin">Admin</a>
      </Badge>,
    );

    const link = screen.getByRole("link", { name: "Admin" });
    expect(link.dataset.slot).toBe("badge");
    expect(link.dataset.variant).toBe("outline");
    expect(link.className).toContain("border-border");
  });
});
