import { expect, it } from "vitest";
import { orgChartCss } from "./org-chart-lines.js";

// Where the lines run is tried in a browser, in e2e/items/org-chart.spec.ts.

it("holds no sign that React 18 writes as an entity", () => {
  expect(orgChartCss).not.toMatch(/[&<>"']/);
});

it("is a text that a browser can read to its end", () => {
  const style = document.createElement("style");
  style.textContent = orgChartCss;
  document.head.append(style);
  expect(style.sheet?.cssRules.length).toBeGreaterThan(5);
  expect(orgChartCss.split("{").length).toBe(orgChartCss.split("}").length);
  expect(orgChartCss).not.toMatch(/undefined|\$\{/);
  style.remove();
});
