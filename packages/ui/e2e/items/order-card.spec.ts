import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import { seenFromLeft } from "./page.js";

const open = fixture("../items/order-card.fixture");

test("the card opens the order wherever it is pressed, but for its actions and its number", async ({
  page,
}) => {
  await open(page);
  const card = page.locator("#w600 [data-slot=order-card]");
  await card.locator("[data-slot=order-card-list]").click({ force: true });
  await expect(page).toHaveURL(/#order-600$/);
  await card.getByRole("link", { name: /^Track parcel/ }).click();
  await expect(page).toHaveURL(/#track$/);
  await card.locator("[data-slot=order-card-number]").dblclick();
  await expect(page).toHaveURL(/#track$/);
  expect(await page.evaluate(() => String(getSelection()))).not.toBe("");
});

test("a long number wraps, nothing leaves the card, and a narrow row is a card", async ({
  page,
}) => {
  await open(page);
  for (const width of [320, 460, 600, 900]) {
    const card = page.locator(`#w${width} [data-slot=order-card]`);
    const { over, stacked } = await card.evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      const header = el.querySelector("[data-slot=order-card-header]")?.getBoundingClientRect();
      const items = el.querySelector("[data-slot=order-card-items]")?.getBoundingClientRect();
      return {
        over: [...el.querySelectorAll("[data-slot]")]
          .filter((part) => part.getAttribute("data-slot") !== "order-card-progress")
          .filter((part) => {
            const box = part.getBoundingClientRect();
            return box.width > 1 && (box.left < left - 1 || box.right > right + 1);
          })
          .map((part) => part.getAttribute("data-slot")),
        stacked: (header?.bottom ?? 0) <= (items?.top ?? 0),
      };
    });
    expect(over, `${width}`).toEqual([]);
    expect(stacked, `${width}`).toBe(width < 480);
  }
});

test("the state stays readable at 320 px with text of twice the size, above the total", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const card = page.locator("#w320 [data-slot=order-card]");
  const state = await card.locator("[data-slot=order-card-main]").boundingBox();
  const total = await card.locator("[data-slot=order-card-total]").boundingBox();
  if (!state || !total) throw new Error("Both are in the card.");
  expect(state.width).toBeGreaterThan(200);
  expect(total.y).toBeGreaterThanOrEqual(state.y + state.height);
});

test("the day keeps its order on a page from right to left in another language", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect(await seenFromLeft(page.locator("#w900 [data-slot=order-card-date]"))).toBe("18 Dec 2026");
});
