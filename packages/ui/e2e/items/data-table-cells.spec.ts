import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("data-table-cells");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const row = (page: Page, text: string) =>
  page.getByRole("table", { name: "Orders" }).locator("tbody tr").filter({ hasText: text });
const done = (page: Page) => page.locator("#done");

test("bars are drawn as long as what they stand for", { tag: "@engines" }, async ({ page }) => {
  await open(page, "InTable");
  for (const cell of ["bar-cell", "progress-cell"]) {
    const sizes = async (name: string) => {
      const bar = row(page, name).locator(`[data-slot=${cell}] [data-slot=cell-bar]`);
      return [await box(bar), await box(bar.locator("[data-slot=cell-bar-fill]"))] as const;
    };
    const [whole, full] = await sizes("Ada");
    expect(whole.height, cell).toBe(6);
    expect(whole.width, cell).toBeGreaterThanOrEqual(32);
    expect(full.width, cell).toBeCloseTo(whole.width, 0);
    const [other, half] = await sizes("Lin");
    // As wide in every row, or they couldn't be compared.
    expect(other.width, cell).toBeCloseTo(whole.width, 0);
    expect(half.width, cell).toBeCloseTo(other.width / 2, 0);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`numbers and the dash for a missing one end below their header, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "InTable", { dir });
    const end = async (locator: Locator) => {
      const { x, width } = await box(locator);
      return dir === "ltr" ? x + width : x;
    };
    const head = page.getByRole("columnheader", { name: "Amount" });
    const pad = await head.evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingRight));
    const edge = (await end(head)) + (dir === "ltr" ? -pad : pad);
    for (const [name, slot] of [
      ["Ada", "number-cell"],
      ["Lin", "number-cell"],
      ["Tom", "empty-cell"],
    ] as const) {
      const at = await end(row(page, name).locator("td").nth(1).locator(`[data-slot=${slot}]`));
      expect(Math.abs(at - edge), name).toBeLessThanOrEqual(1);
    }
  });
}

test("a cut text opens by keyboard and gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InTable");
  const more = row(page, "Ada").getByRole("button", { name: "Show the whole text" });
  // The one that fits has no button.
  await expect(row(page, "Lin").getByRole("button", { name: "Show the whole text" })).toHaveCount(
    0,
  );
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("but Thursday");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(more).toBeFocused();
  await expect(done(page)).toHaveText("");
});

test("what is pressed in a cell doesn't press its row", { tag: "@engines" }, async ({ page }) => {
  await open(page, "InTable");
  await row(page, "Tom").getByRole("button", { name: "2 more" }).click();
  await expect(page.getByRole("dialog", { name: "Tags" })).toContainText("Repairs");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Actions for Tom" }).click();
  await page.getByRole("menuitem", { name: "Open" }).click();
  await expect(done(page)).toHaveText("opened Tom");
  // Outside of them the row is pressed.
  await row(page, "Lin").locator("[data-slot=bar-cell]").click();
  await expect(done(page)).toHaveText("pressed Lin");
});

for (const dark of [false, true]) {
  test(`every tint leaves its number a contrast of 4.5, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Tints", { dark });
    const ratios = await page.evaluate(() => {
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!pen) throw new Error("no canvas");
      /** The colours, one laid over the other. */
      const over = (...colours: string[]) => {
        pen.clearRect(0, 0, 1, 1);
        for (const colour of colours) {
          pen.fillStyle = colour;
          pen.fillRect(0, 0, 1, 1);
        }
        const [r = 0, g = 0, b = 0] = [...pen.getImageData(0, 0, 1, 1).data].map((part) => {
          const share = part / 255;
          return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ground = getComputedStyle(document.body).backgroundColor;
      return [...document.querySelectorAll("[data-slot=number-cell]")].map((el) => {
        const { color, backgroundColor } = getComputedStyle(el);
        const [low = 0, high = 0] = [
          over(ground, backgroundColor),
          over(ground, backgroundColor, color),
        ].sort((a, b) => a - b);
        return (high + 0.05) / (low + 0.05);
      });
    });
    expect(ratios).toHaveLength(10);
    expect(Math.min(...ratios), ratios.map((each) => each.toFixed(1)).join(" ")).toBeGreaterThan(
      4.5,
    );
  });
}

test.describe("in another language and time zone than the server's", () => {
  test.use({ locale: "de-DE", timezoneId: "Pacific/Auckland" });
  test("a day stays that day, and a moment becomes the day it is here", {
    tag: "@engines",
  }, async ({ page }) => {
    // The page fails on every word about a mismatch in the console.
    await open(page, "Elsewhere");
    await expect(page.locator("#day")).toContainText("29");
    await expect(page.locator("#moment")).toContainText("30");
    await expect(page.locator("#number")).toContainText("1.234.567,50");
  });
});

test("reads without the script", async ({ page }) => {
  await open(page, "Elsewhere", { hydrate: "never" });
  await expect(page.locator("#day time")).toHaveAttribute("datetime", "2026-03-29");
  await expect(page.locator("#trend")).toContainText("Down 75% over 4 points");
});
