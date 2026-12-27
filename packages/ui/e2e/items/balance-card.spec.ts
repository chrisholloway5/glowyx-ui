import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("balance-card");
const engines = { tag: "@engines" };

const eyes = (page: Page) => page.getByRole("button", { name: "Hide amounts" });
const body = (page: Page) => page.locator("body").innerHTML();
/** Where each part of the cards stands, without what is in the figures. */
const boxes = (page: Page) =>
  page
    .locator("[data-slot=balance-card], [data-slot=balance-card] > *, dt, dd")
    .evaluateAll((all) =>
      all.map((each) => {
        const { x, y, height } = each.getBoundingClientRect();
        return [each.getAttribute("data-slot"), Math.round(x), Math.round(y), Math.round(height)];
      }),
    );

test(
  "one press covers all cards, moves nothing, and holds at the next visit",
  engines,
  async ({ page }) => {
    await open(page, "Kept");
    await expect(page.getByText("€1,240.50")).toBeVisible();
    const before = await boxes(page);
    await eyes(page).first().focus();
    await page.keyboard.press("Space");
    await expect(eyes(page).last()).toHaveAttribute("aria-pressed", "true");
    expect(await body(page)).not.toMatch(/1,240|1,190|900/);
    expect(await boxes(page)).toEqual(before);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("figures"))).toContain("true");
    await open(page, "Kept");
    await expect(eyes(page).first()).toHaveAttribute("aria-pressed", "true");
    expect(await body(page)).not.toMatch(/1,240|1,190|900/);
  },
);

test("no figure is seen before the page knows whether it may show it", async ({ page }) => {
  await open(page, "Kept", { hydrate: "never" });
  expect(await body(page)).not.toMatch(/1,240|1,190|900/);
  await expect(page.locator("dd").first()).toContainText("••••••");
});

test("nothing moves when the page wakes up", async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "Opens", { hydrate: "never" });
    const before = await boxes(page);
    await open(page, "Opens");
    expect(await boxes(page), `${width}px`).toEqual(before);
  }
});

test("the card opens the account, and what is on it does its own", engines, async ({ page }) => {
  await open(page, "Opens");
  const hash = () => page.evaluate(() => location.hash);
  await eyes(page).click();
  await expect(eyes(page)).toHaveAttribute("aria-pressed", "true");
  await eyes(page).click();
  await page.getByRole("button", { name: "Send" }).click();
  // The number can be marked with the pointer.
  await page.getByText("IE29 AIBK 9311 5212 3456 78").click({ clickCount: 3 });
  expect(await page.evaluate(() => getSelection()?.toString())).toContain("9311 5212");
  expect(await hash()).toBe("");
  // The link's surface lies over the figure, and gets the press.
  await page.getByText("€1,240.50").click({ force: true });
  expect(await hash()).toBe("#everyday");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`billions and long names fit into 220 pixels, ${dir}`, engines, async ({ page }) => {
    await open(page, "Narrow", { dir });
    // Of the fonts that are on most computers, the one with the widest letters.
    await page.addStyleTag({ content: "body{font-family:Verdana,'DejaVu Sans',sans-serif}" });
    const out = await page.locator("#narrow").evaluate((box) => {
      const room = box.getBoundingClientRect();
      return [...box.querySelectorAll<HTMLElement>("*")]
        .filter((each) => !each.closest(".sr-only, svg"))
        .filter((each) => {
          const { left, right, width } = each.getBoundingClientRect();
          return width > 0 && (left < room.left - 1 || right > room.right + 1);
        })
        .map((each) => `${each.tagName} ${each.dataset.slot}`);
    });
    expect(out).toEqual([]);
    // The long balance is smaller, and still in its line.
    const cut = await page.locator("[data-slot=balance-card-figure]").evaluateAll((all) =>
      all.map((each) => {
        const line = each.parentElement as HTMLElement;
        return each.getBoundingClientRect().width <= line.clientWidth + 1;
      }),
    );
    expect(cut).toEqual([true, true, true]);
  });
}
