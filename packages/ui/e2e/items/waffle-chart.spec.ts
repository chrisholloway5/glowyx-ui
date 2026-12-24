import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/waffle-chart.fixture");

test("knows the part under the pointer, and picks it", async ({ page }) => {
  await open(page);
  const svg = page.getByTestId("energy").locator("[data-slot=waffle-chart-svg]");
  const { width, height } = (await svg.boundingBox()) as { width: number; height: number };
  expect(Math.abs(width - height)).toBeLessThan(1);

  const tooltip = page.locator("[data-slot=chart-tooltip]");
  await svg.hover({ position: { x: width * 0.55, y: height * 0.95 } });
  await expect(tooltip).toContainText("Wind");
  // On a gap between two squares it stays.
  await svg.hover({ position: { x: width * 0.5, y: height * 0.35 } });
  await expect(tooltip).toContainText("Solar");
  await svg.click({ position: { x: width * 0.5, y: height * 0.35 } });
  await expect(page.getByRole("button", { name: "Solar" })).toHaveAttribute("aria-pressed", "true");
  await svg.hover({ position: { x: width * 0.55, y: height * 0.05 } });
  await expect(tooltip).toHaveCount(0);
});

test("is as wide as its squares without a legend", async ({ page }) => {
  await open(page);
  const box = await page.getByTestId("alone").boundingBox();
  expect(box?.width).toBe(128);
  expect(Math.round(box?.height ?? 0)).toBe(128);
});

test("draws an icon as large as its cell, whatever size it says", async ({ page }) => {
  await open(page);
  const chart = page.getByTestId("icons");
  const svg = await chart.locator("[data-slot=waffle-chart-svg]").boundingBox();
  const icons = await chart.locator("use").evaluateAll((uses) =>
    uses.map((use) => {
      const { width, right, bottom } = use.getBoundingClientRect();
      return { width, right, bottom };
    }),
  );
  expect(icons).toHaveLength(4);
  for (const { width, right, bottom } of icons) {
    expect(width).toBeLessThanOrEqual((svg?.width ?? 0) / 2);
    expect(width).toBeGreaterThan((svg?.width ?? 0) / 3);
    expect(right).toBeLessThanOrEqual((svg?.x ?? 0) + (svg?.width ?? 0) + 0.5);
    expect(bottom).toBeLessThanOrEqual((svg?.y ?? 0) + (svg?.height ?? 0) + 0.5);
  }
});
