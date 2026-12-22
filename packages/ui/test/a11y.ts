import axe from "axe-core";
import { expect } from "vitest";

/** Run axe over `container` and fail with the rule ids of any violations. */
export async function expectNoA11yViolations(container: Element): Promise<void> {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
}
