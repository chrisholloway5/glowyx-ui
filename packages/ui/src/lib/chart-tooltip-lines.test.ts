import { expect, it } from "vitest";
import { tooltipLines } from "./chart-tooltip-lines.js";

// That the value goes to a line of its own on a phone is in e2e/items/range-area-chart.spec.ts.
it("only touches the tooltip's own parts", () => {
  for (const name of tooltipLines.split(" ")) {
    expect(name).toMatch(/^\[&_\[data-slot=chart-tooltip-(row|label|value)\]\]:/);
  }
});
