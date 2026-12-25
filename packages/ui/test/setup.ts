// The matchers go onto the expect this file imports. "@testing-library/jest-dom/vitest" would add them
// to the vitest it imports for itself, and when the suite runs from a lowercase drive letter on
// Windows (c:\…, as VS Code terminals start) Node loads that as a second copy the tests never use.

import * as matchers from "@testing-library/jest-dom/matchers";
import type {} from "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, expect } from "vitest";
import { installObserverMocks, resetObserverMocks } from "./observers.js";

// Its types describe a CommonJS module, so TypeScript adds a `default` the ESM build does not have.
expect.extend(matchers as Omit<typeof matchers, "default">);

// What a test waits for may take longer than the usual second when other work shares the machine.
configure({ asyncUtilTimeout: 5_000 });

installObserverMocks();

afterEach(() => {
  cleanup();
  resetObserverMocks();
});
