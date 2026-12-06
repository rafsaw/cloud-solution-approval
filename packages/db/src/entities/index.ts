import { Solution } from "./Solution";
import { SolutionElement } from "./SolutionElement";
import { Vendor } from "./Vendor";

export { Solution, SolutionElement, Vendor };

/** Explicit entity list — no folder globbing, so discovery works inside the Next.js bundle too. */
export const entities = [Vendor, Solution, SolutionElement];
