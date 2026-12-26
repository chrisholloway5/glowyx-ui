import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("heading-group");
const everywhere = { tag: "@engines" };

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

test("each part has its space, and one that is left out has none", everywhere, async ({ page }) => {
  await open(page, "Parts");
  const all = page.getByTestId("all");
  const [eyebrow, heading, lead] = await Promise.all([
    box(all.locator("[data-slot=heading-eyebrow]")),
    box(all.getByRole("heading")),
    box(all.locator("[data-slot=heading-lead]")),
  ]);
  expect(heading.y - eyebrow.y - eyebrow.height).toBeCloseTo(12, 0);
  expect(lead.y - heading.y - heading.height).toBeCloseTo(16, 0);
  const alone = page.getByTestId("heading");
  expect((await box(alone)).height).toBeCloseTo((await box(alone.getByRole("heading"))).height, 0);
  // A margin class of its own goes first.
  const own = page.getByTestId("lead");
  const above = await box(own.getByRole("heading"));
  const below = await box(own.locator("[data-slot=heading-lead]"));
  expect(below.y - above.y - above.height).toBeCloseTo(40, 0);
});

test(
  "in the middle all parts are, and the lead keeps its measure",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await open(page, "Middle");
    const group = await box(page.getByTestId("group"));
    const middle = group.x + group.width / 2;
    for (const slot of ["heading-eyebrow", "heading", "heading-lead"]) {
      const part = await box(page.locator(`[data-slot=${slot}]`));
      expect(Math.abs(part.x + part.width / 2 - middle)).toBeLessThan(1);
    }
    const lead = page.locator("[data-slot=heading-lead]");
    const characters = await lead.evaluate((element) => {
      const zero = document.createElement("span");
      zero.textContent = "0".repeat(100);
      element.append(zero);
      zero.style.whiteSpace = "nowrap";
      const width = zero.getBoundingClientRect().width / 100;
      zero.remove();
      return element.getBoundingClientRect().width / width;
    });
    expect(characters).toBeGreaterThan(58);
    expect(characters).toBeLessThan(61);
  },
);

for (const width of [220, 320]) {
  test(`long words stay within ${width}px`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "Middle");
    const wide = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await wide()).toBeLessThanOrEqual(0);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    expect(await wide()).toBeLessThanOrEqual(0);
  });
}
