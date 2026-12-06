import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { solutionFixtures } from "../../../../../../test/fixtures";
import { renderServerComponent } from "../../../../../../test/render-server-component";

const connection = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock("next/server", () => ({ connection }));
const listSolutions = vi.hoisted(() => vi.fn());
vi.mock("@/server/container", () => ({
  createRequestScope: () => Promise.resolve({ cradle: { solutionService: { listSolutions } } }),
}));

const { default: AdminPage } = await import("./page");

describe("admin solutions page", () => {
  it("shows a card per solution with a table of its elements and their statuses", async () => {
    listSolutions.mockResolvedValue(solutionFixtures);

    await renderServerComponent(<AdminPage />);

    expect(connection).toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 1, name: "Solutions" })).toBeDefined();
    expect(screen.getByRole("link", { name: "View public site" }).getAttribute("href")).toBe("/");

    const [atlasTable, kestrelTable] = screen.getAllByRole("table");
    const atlasRows = within(atlasTable as HTMLElement).getAllByRole("row");
    expect(atlasRows.map((row) => row.textContent)).toEqual([
      "ElementKindVersionStatus",
      "Managed PostgreSQLCloud component16.4Approved",
      "Cloud ArchitectTeam role—Pending",
    ]);
    expect(within(kestrelTable as HTMLElement).getAllByRole("row")[1]?.textContent).toBe(
      "git.cirruslane.example/kestrelCode repository—Rejected",
    );

    expect(screen.getByText("Nimbus Forge Ltd. · Stage: MVP")).toBeDefined();
    expect(screen.getByText("Cirrus Lane Systems · Stage: POC")).toBeDefined();
    // Status is shown as text, not only as colour; each status maps to its own badge variant.
    const badgeVariants = screen.getAllByText(/^(Pending|Approved|Rejected)$/).map((badge) => [
      badge.textContent,
      badge.dataset.variant,
    ]);
    expect(new Map(badgeVariants as [string, string][])).toEqual(
      new Map([
        ["Pending", "secondary"],
        ["Approved", "default"],
        ["Rejected", "destructive"],
      ]),
    );
  });
});
