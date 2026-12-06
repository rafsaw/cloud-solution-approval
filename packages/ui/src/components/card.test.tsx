import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

describe("Card", () => {
  it("renders every part with its slot, base classes and extra classes", () => {
    render(
      <Card className="c-card">
        <CardHeader className="c-header">
          <CardTitle className="c-title">Atlas Ledger</CardTitle>
          <CardDescription className="c-description">Nimbus Forge Ltd.</CardDescription>
          <CardAction className="c-action">Action</CardAction>
        </CardHeader>
        <CardContent className="c-content">Content</CardContent>
        <CardFooter className="c-footer">Footer</CardFooter>
      </Card>,
    );

    const parts = [
      ["Atlas Ledger", "card-title", "c-title"],
      ["Nimbus Forge Ltd.", "card-description", "c-description"],
      ["Action", "card-action", "c-action"],
      ["Content", "card-content", "c-content"],
      ["Footer", "card-footer", "c-footer"],
    ] as const;
    for (const [text, slot, extraClass] of parts) {
      const element = screen.getByText(text);
      expect(element.dataset.slot).toBe(slot);
      expect(element.className).toContain(extraClass);
    }

    const header = screen.getByText("Atlas Ledger").parentElement;
    expect(header?.dataset.slot).toBe("card-header");
    expect(header?.className).toContain("c-header");
    const card = header?.parentElement;
    expect(card?.dataset.slot).toBe("card");
    expect(card?.className).toContain("rounded-xl");
    expect(card?.className).toContain("c-card");
  });
});
