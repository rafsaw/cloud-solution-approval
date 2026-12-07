import { fileURLToPath } from "node:url";
import { expect, it, vi } from "vitest";

const deps = { nodeVersion: "fake" };
vi.mock("./system.ts", () => ({ createSystem: vi.fn(() => deps) }));
vi.mock("./steps.ts", () => ({ runSetup: vi.fn(() => 0) }));

const { createSystem } = await import("./system.ts");
const { runSetup } = await import("./steps.ts");
const { main } = await import("./main.ts");

it("runs the setup against the repository root and returns its exit code", () => {
  vi.mocked(runSetup).mockReturnValue(1);
  expect(main()).toBe(1);
  const root = fileURLToPath(new URL("../..", import.meta.url));
  expect(createSystem).toHaveBeenCalledWith(root, process.platform, process.versions.node);
  expect(runSetup).toHaveBeenCalledWith(deps);
});
