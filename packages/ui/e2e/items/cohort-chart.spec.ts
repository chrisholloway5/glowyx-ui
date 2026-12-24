import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/cohort-chart.fixture");

test("keeps names and sizes in view while its periods scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  const box = page.getByRole("group", { name: "Retention" });
  const name = page.getByRole("rowheader", { name: "Week 1", exact: true });
  const size = page
    .getByRole("row", { name: /^Week 1 / })
    .getByRole("cell")
    .first();
  const before = [await name.boundingBox(), await size.boundingBox()];
  await box.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect(page.getByRole("columnheader", { name: "11" })).toBeInViewport();
  const after = [await name.boundingBox(), await size.boundingBox()];
  for (const [i, rect] of after.entries()) {
    // The table lets its second column lie a pixel over the first.
    expect(Math.abs((rect?.x ?? -9) - (before[i]?.x ?? 0))).toBeLessThan(2);
  }
  // Nothing scrolls by a stray pixel from top to bottom.
  expect(await box.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
});

test("writes a name that begins with a number in its own order in a right-to-left page", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const [number, word] = await page
    .getByRole("button", { name: "3 February", exact: true })
    .evaluate((button) => {
      const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT).nextNode() as Text;
      return [0, 2].map((at) => {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        return range.getBoundingClientRect().x;
      });
    });
  expect(number).toBeLessThan(word as number);
});

test("fills its rows with cells of one height, and picks a cohort", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("group", { name: "Retention" })).toHaveCount(0);
  const heights = await page
    .locator("[data-slot=cohort-chart-cell]")
    .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().height)));
  expect(new Set(heights).size).toBe(1);
  // The box around the table cuts nothing off a cell in its corner.
  const radius = (slot: string) =>
    page
      .locator(`[data-slot=${slot}]`)
      .first()
      .evaluate((element) => Number.parseFloat(getComputedStyle(element).borderBottomRightRadius));
  expect(await radius("table-container")).toBeLessThanOrEqual(
    (await radius("cohort-chart-cell")) + 1,
  );
  const pick = page.getByRole("button", { name: "Week 3", exact: true });
  expect((await pick.boundingBox())?.height).toBeGreaterThanOrEqual(24);
  await pick.click();
  await expect(pick).toHaveAttribute("aria-pressed", "true");
});
