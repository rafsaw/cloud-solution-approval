import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button, buttonVariants } from "./button";

describe("Button", () => {
  it("renders a button with the default variant and size and handles clicks", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Approve</Button>);

    const button = screen.getByRole("button", { name: "Approve" });
    expect(button.dataset.variant).toBe("default");
    expect(button.dataset.size).toBe("default");
    expect(button.className).toContain(buttonVariants());
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("applies variant, size and extra classes", () => {
    render(
      <Button variant="outline" size="sm" className="mt-6">
        Back
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Back" });
    expect(button.dataset.variant).toBe("outline");
    expect(button.dataset.size).toBe("sm");
    expect(button.className).toContain("mt-6");
    expect(button.className).toContain("h-8");
  });

  it("renders its child element with asChild", () => {
    render(
      <Button asChild variant="link">
        <a href="#details">Details</a>
      </Button>,
    );

    const link = screen.getByRole("link", { name: "Details" });
    expect(link.dataset.slot).toBe("button");
    expect(link.dataset.variant).toBe("link");
  });
});
