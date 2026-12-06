import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library unmounts automatically only with Vitest globals, which this project does not enable.
afterEach(() => {
  cleanup();
});
