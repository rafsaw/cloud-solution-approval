import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { solutionFixtures } from "../../../../../test/fixtures";
import { renderServerComponent } from "../../../../../test/render-server-component";

const connection = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock("next/server", () => ({ connection }));
const listSolutions = vi.hoisted(() => vi.fn());
vi.mock("@/server/container", () => ({
  createRequestScope: () => Promise.resolve({ cradle: { solutionService: { listSolutions } } }),
}));

const { default: Home } = await import("./page");

describe("public home page", () => {
  it("lists every solution with vendor, stage, status and approval progress", async () => {
    listSolutions.mockResolvedValue(solutionFixtures);

    await renderServerComponent(<Home />);

    expect(connection).toHaveBeenCalled(); // database data is request-time data
    expect(screen.getByRole("heading", { level: 1, name: "Cloud Solution Approval" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Admin panel →" }).getAttribute("href")).toBe("/admin");

    const [atlas, kestrel] = screen.getAllByRole("listitem");
    expect(atlas).toBeDefined();
    const atlasItem = within(atlas as HTMLElement);
    expect(atlasItem.getByRole("heading", { name: "Atlas Ledger" })).toBeDefined();
    expect(atlasItem.getByText("Pending")).toBeDefined();
    expect(atlasItem.getByText("Nimbus Forge Ltd. · MVP")).toBeDefined();
    expect(atlasItem.getByText(/Invoice reconciliation platform/)).toBeDefined();
    expect(atlasItem.getByText("1 of 2 elements approved")).toBeDefined();

    const kestrelItem = within(kestrel as HTMLElement);
    expect(kestrelItem.getByText("Rejected")).toBeDefined();
    expect(kestrelItem.getByText("Cirrus Lane Systems · POC")).toBeDefined();
    expect(kestrelItem.getByText("0 of 1 elements approved")).toBeDefined();
    expect(kestrelItem.queryAllByText(/./, { selector: "p.text-slate-700" })).toEqual([]); // no description
  });

  it("renders an empty list when there are no solutions", async () => {
    listSolutions.mockResolvedValue([]);

    await renderServerComponent(<Home />);

    expect(screen.getByRole("list").children).toHaveLength(0);
  });
});
