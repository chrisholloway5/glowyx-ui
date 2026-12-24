import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/bar-race-chart.fixture");
const chartOf = (page: Page, name: string) => page.getByRole("figure", { name, exact: true });
const part = (within: Locator, name: string) =>
  within.locator(`[data-slot="bar-race-chart-${name}"]`);

async function box(of: Locator) {
  const found = await of.boundingBox();
  if (!found) throw new Error("A part has no box");
  return found;
}

test("writes each name once, in its bar or after it, and the number beyond the bar", async ({
  page,
}) => {
  await open(page);
  for (const name of ["Narrow", "Wide", "Mirrored"]) {
    const chart = chartOf(page, name);
    const frame = await box(chart);
    for (const row of await part(chart, "row").all()) {
      const which = `${name} ${await row.getAttribute("data-name")}`;
      const bar = await box(part(row, "bar"));
      const within = await box(part(row, "name"));
      const after = await box(part(row, "name-after"));
      expect(within.width > 1, which).toBe(after.width <= 1);
      // At the end that says the value, on every page.
      if (within.width > 1) {
        expect(Math.abs(within.x + within.width - bar.x - bar.width), which).toBeLessThan(1.5);
      }
      const value = await box(part(row, "value"));
      expect(value.x, which).toBeGreaterThan(bar.x + bar.width);
      expect(value.x + value.width, which).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
      if (after.width > 1) expect(value.x, which).toBeGreaterThanOrEqual(after.x + after.width);
    }
  }
});

test("keeps names beside the bars off them and in the chart", async ({ page }) => {
  await open(page);
  const chart = chartOf(page, "Narrow beside");
  const frame = await box(chart);
  for (const row of await part(chart, "row").all()) {
    const text = await box(part(row, "name-text"));
    expect(text.x).toBeGreaterThanOrEqual(frame.x - 0.5);
    expect(text.x + text.width).toBeLessThan((await box(part(row, "bar"))).x);
  }
});

test("has the player as wide as the chart, below the axis", async ({ page }) => {
  await open(page);
  for (const name of ["Narrow beside", "Wide"]) {
    const chart = chartOf(page, name);
    const frame = await box(chart);
    const player = await box(part(chart, "player"));
    expect(Math.abs(player.width - frame.width), name).toBeLessThan(1);
    expect(player.y + player.height, name).toBeLessThanOrEqual(frame.y + frame.height + 0.5);
    const axis = await box(part(chart, "value-axis"));
    expect(player.y, name).toBeGreaterThanOrEqual(axis.y + axis.height);
  }
});

test("plays to the end, where the bars have changed places", async ({ page }) => {
  await open(page);
  const chart = chartOf(page, "Wide");
  await chart.getByRole("button", { name: "Play" }).click();
  await expect(chart.getByRole("button", { name: "Restart" })).toBeVisible();
  const [oslo, other] = [
    chart.locator('[data-name="Oslo"]'),
    chart.locator('[data-name^="Kirkju"]'),
  ];
  await expect(part(other, "value")).toHaveText("9,900");
  await expect.poll(async () => (await box(oslo)).y - (await box(other)).y).toBeGreaterThan(30);
});
