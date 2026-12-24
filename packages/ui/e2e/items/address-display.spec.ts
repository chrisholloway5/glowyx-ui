import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("address-display");
const engines = { tag: "@engines" };

test(
  "gives clean lines to someone who selects and copies it",
  engines,
  async ({ page, browserName }) => {
    test.skip(
      browserName === "firefox",
      "it puts a space between the lines that are drawn as blocks",
    );
    await open(page, "Lines");
    const selected = await page.evaluate(() => {
      const display = document.querySelector("[data-slot=address-display]");
      if (display) getSelection()?.selectAllChildren(display);
      return getSelection()?.toString();
    });
    expect(selected?.trim().split(/\n+/)).toEqual([
      "Tom Ashby",
      "4 Quayside Row",
      "Bristol",
      "BS1 4ST",
      "United Kingdom",
    ]);
  },
);

test("never breaks a line within the postcode", engines, async ({ page }) => {
  await open(page, "Inline");
  const postcode = page.locator("[data-slot=address-display-postcode]");
  for (let width = 400; width >= 90; width -= 10) {
    const pieces = await page.locator("#room").evaluate((el, width) => {
      el.style.width = `${width}px`;
      const code = el.querySelector("[data-slot=address-display-postcode]");
      return code?.getClientRects().length;
    }, width);
    expect(pieces, `at ${width}px`).toBe(1);
  }
  await expect(postcode).toHaveText("BS1 4ST");
});

test(
  "keeps an Arabic address at the page's side, and its house number in place",
  engines,
  async ({ page }) => {
    await open(page, "Foreign");
    const line = page.locator("[data-slot=address-display-line]", { hasText: "شارع" });
    const { start, number, word } = await line.evaluate((el) => {
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
      const at = (from: number, to: number) => {
        const range = document.createRange();
        range.setStart(text, from);
        range.setEnd(text, to);
        return range.getBoundingClientRect().left;
      };
      return {
        start: el.parentElement?.getBoundingClientRect().left,
        number: at(0, 2),
        word: at(3, 7),
      };
    });
    // The words run from right to left after the number that begins them.
    expect(number).toBeGreaterThan(word);
    expect(word).toBeLessThan((start ?? 0) + 60);
  },
);
