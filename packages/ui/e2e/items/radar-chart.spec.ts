import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/radar-chart.fixture");

const chart = (page: Page, width: number) => page.getByRole("figure", { name: `Radar ${width}` });
const part = (page: Page, width: number, slot: string) =>
  chart(page, width).locator(`[data-slot="${slot}"]`);
const box = async (page: Page, width: number, slot: string) => {
  const found = await part(page, width, slot).boundingBox();
  if (!found) throw new Error(`${slot} has no box.`);
  return found;
};

test("the names fit in every width", async ({ page }) => {
  await open(page);
  for (const width of [280, 320, 480, 900]) {
    const figure = await chart(page, width).boundingBox();
    const names = await chart(page, width)
      .locator('[data-slot="radar-chart-grid-name"], [data-slot="radar-chart-grid-key-item"]')
      .evaluateAll((all) =>
        all.flatMap((el) => {
          const { left, right, width } = el.getBoundingClientRect();
          return width > 0 ? [{ left, right }] : [];
        }),
      );
    expect(names.length).toBeGreaterThanOrEqual(6);
    for (const { left, right } of names) {
      expect(left).toBeGreaterThanOrEqual((figure?.x ?? 0) - 0.5);
      expect(right).toBeLessThanOrEqual((figure?.x ?? 0) + width + 0.5);
    }
  }
});

test("the pointer finds the spoke it is on, and the tooltip leaves it free", async ({ page }) => {
  await open(page);
  for (const width of [280, 480]) {
    await part(page, width, "radar-chart-plot").scrollIntoViewIfNeeded();
    const circle = await box(page, width, "radar-chart-grid-square");
    for (const [row, name] of [
      [0, "Speed"],
      [1, "Ease of learning"],
      [3, "Documentation"],
      [5, "Price"],
    ] as const) {
      const angle = (row * Math.PI) / 3;
      const at = {
        x: circle.x + (circle.width / 2) * (1 + 0.8 * Math.sin(angle)),
        y: circle.y + (circle.height / 2) * (1 - 0.8 * Math.cos(angle)),
      };
      await page.mouse.move(at.x, at.y);
      await expect(part(page, width, "chart-tooltip-title")).toHaveText(name);
      const card = await box(page, width, "chart-tooltip");
      const covered =
        at.x > card.x && at.x < card.x + card.width && at.y > card.y && at.y < card.y + card.height;
      expect(covered, `${width} ${name}`).toBe(false);
      const plot = await box(page, width, "radar-chart-plot");
      expect(card.x).toBeGreaterThanOrEqual(plot.x - 0.5);
      expect(card.x + card.width).toBeLessThanOrEqual(plot.x + plot.width + 0.5);
    }
  }
});
