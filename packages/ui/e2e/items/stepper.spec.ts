import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/stepper.fixture");

const setWidth = (page: Page, width: number) =>
  page.getByTestId("box").evaluate((box, width) => {
    box.style.width = `${width}px`;
  }, width);

/** The names that people see: hidden text is one pixel wide. */
const seen = (page: Page, label: string) =>
  page
    .getByRole("navigation", { name: label })
    .locator("[data-slot=stepper-title]")
    .evaluateAll((titles) =>
      titles
        .filter((title) => title.getBoundingClientRect().width > 1)
        .map((title) => title.querySelector("[data-slot=stepper-title-text]")?.textContent),
    );

for (const dir of ["ltr", "rtl"] as const) {
  // It counts on em in a container query, which each browser has to read the same way.
  test(`shows as many names as its own box has room for, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    const all = [/Cart/, /Address/, /Payment/, /Look over/, /Done/];
    const nav = page.getByRole("navigation", { name: "compact" });
    expect(await seen(page, "compact")).toHaveLength(5);
    await expect(nav.getByText("Step 3 of 5")).toHaveCSS("position", "absolute");

    await setWidth(page, 440);
    expect(await seen(page, "compact")).toEqual(["Payment"]);
    expect(await seen(page, "bar")).toEqual(["Payment"]);
    // The others are still there to press, by name, and a bar without one is no thinner than a finger needs.
    const bars = page.getByRole("navigation", { name: "bar" }).getByRole("button");
    expect((await bars.first().boundingBox())?.height).toBeGreaterThanOrEqual(24);
    await expect(nav.getByRole("button")).toHaveCount(5);
    for (const [i, name] of all.entries()) {
      await expect(nav.getByRole("button").nth(i)).toHaveAccessibleName(name);
    }
    // No circle lies over another.
    const boxes = await nav
      .locator("[data-slot=stepper-indicator]")
      .evaluateAll((circles) => circles.map((circle) => circle.getBoundingClientRect().x));
    const sorted = [...boxes].sort((a, b) => a - b);
    for (const [i, x] of sorted.slice(1).entries()) {
      expect(x - (sorted[i] as number)).toBeGreaterThan(40);
    }

    await setWidth(page, 280);
    await expect(nav.getByRole("button")).toHaveCount(1);
    await expect(nav.getByText("Step 3 of 5")).toHaveCSS("position", "static");
    expect(await seen(page, "compact")).toEqual(["Payment"]);
    // The one that turns vertical keeps all of them.
    expect(await seen(page, "vertical")).toHaveLength(5);
    expect(
      await page.getByTestId("box").evaluate((box) => box.scrollWidth <= box.clientWidth),
    ).toBe(true);
  });
}
