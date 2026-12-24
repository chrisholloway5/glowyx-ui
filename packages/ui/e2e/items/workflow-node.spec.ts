import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("workflow-node");

async function boxOf(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("It isn't drawn");
  return { ...box, midX: box.x + box.width / 2, midY: box.y + box.height / 2 };
}

test("no state changes the size of a step", async ({ page }) => {
  await open(page, "States");
  const sizes = await page
    .locator("[data-slot=workflow-node]")
    .evaluateAll((all) => all.map((el) => `${el.clientWidth} ${el.clientHeight}`));
  expect(sizes).toHaveLength(10);
  expect(new Set(sizes).size).toBe(1);
});

test("the kind gives way before the state is cut off", async ({ page }) => {
  await open(page, "Small");
  const cut = (slot: string) =>
    page.locator(`[data-slot=workflow-node-${slot}]`).evaluate((el) => {
      const { width } = el.getBoundingClientRect();
      (el as HTMLElement).style.flexShrink = "0";
      const whole = el.getBoundingClientRect().width;
      (el as HTMLElement).style.flexShrink = "";
      return whole - width;
    });
  expect(await cut("kind")).toBeGreaterThan(1);
  expect(await cut("status")).toBeLessThan(0.02);
});

test("a long error stays in one line and opens whole", async ({ page }) => {
  await open(page, "States");
  const line = page.getByRole("button", { name: /^The shop didn't answer/ });
  expect((await boxOf(line)).height).toBeGreaterThanOrEqual(24);
  await line.press("Enter");
  const whole = page.getByRole("dialog", { name: "What went wrong" });
  await expect(whole).toBeVisible();
  expect((await boxOf(whole)).height).toBeGreaterThan(100);
  await page.keyboard.press("Escape");
  await expect(line).toBeFocused();
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`each port stands on the edge, in line with its row, ${dir}`, async ({ page }) => {
    await open(page, "Ways", { dir });
    const step = await boxOf(page.locator("[data-slot=workflow-node]"));
    const [start, end] =
      dir === "ltr" ? [step.x, step.x + step.width] : [step.x + step.width, step.x];
    for (const id of ["yes", "no"]) {
      const row = page.locator(`[data-port=${id}]`);
      const area = await boxOf(row.locator("[data-slot=workflow-port-area]"));
      expect([area.width, area.height]).toEqual([24, 24]);
      expect(Math.abs(area.midX - end)).toBeLessThanOrEqual(1);
      expect(Math.abs(area.midY - (await boxOf(row)).midY)).toBeLessThanOrEqual(1);
    }
    // The first row wraps, or this proves nothing.
    expect((await boxOf(page.locator("[data-port=yes]"))).height).toBeGreaterThan(40);
    const way = await boxOf(page.locator("[data-type=in]:visible"));
    expect([way.width, way.height]).toEqual([24, 24]);
    expect(Math.abs(way.midX - start)).toBeLessThanOrEqual(1);
    expect(Math.abs(way.midY - step.midY)).toBeLessThanOrEqual(1);
  });
}

test("its own ports give way to those that are put in", async ({ page }) => {
  await open(page, "Ways");
  await expect(page.locator("[data-slot=workflow-port]:visible")).toHaveCount(3);
});
