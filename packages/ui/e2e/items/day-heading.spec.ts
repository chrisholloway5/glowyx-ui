import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("day-heading");
const engines = { tag: "@engines" };

test("stays at the top until the next day pushes it away", engines, async ({ page }) => {
  await open(page, "Feed");
  const list = page.locator("#list");
  const tops = () =>
    list.evaluate((el) => {
      const top = el.getBoundingClientRect().top;
      return [...el.querySelectorAll("[data-slot=day-heading]")].map((heading) =>
        Math.round(heading.getBoundingClientRect().top - top),
      );
    });
  await list.evaluate((el) => {
    el.scrollTop = 150;
  });
  await expect.poll(async () => (await tops())[0]).toBe(0);
  // The second day's list goes on under its own heading, and the first is gone.
  await list.evaluate((el) => {
    el.scrollTop = 500;
  });
  await expect.poll(async () => (await tops())[1]).toBe(0);
  expect((await tops())[0]).toBeLessThan(-20);
});

test("does not cover what the focus goes back up to", engines, async ({ page }) => {
  await open(page, "Feed");
  await page.locator("#list").evaluate((el) => {
    el.scrollTop = 250;
  });
  await page.getByRole("button", { name: "2026-12-24 no. 2" }).focus();
  const gap = () =>
    page.evaluate(() => {
      const heading = document.querySelector("[data-slot=day-heading]")?.getBoundingClientRect();
      const button = document.activeElement?.getBoundingClientRect();
      return (button?.top ?? 0) - (heading?.bottom ?? 0);
    });
  await expect.poll(gap).toBeGreaterThanOrEqual(0);
});

test("lets presses beside the small label through", engines, async ({ page }) => {
  await open(page, "Chat");
  await page.locator("#list").evaluate((el) => {
    el.scrollTop = 200;
  });
  const pill = page.locator("[data-slot=day-heading-pill]");
  const box = await pill.boundingBox();
  if (!box) throw new Error("no label");
  // On the label's own line, near the start of the list.
  await page.mouse.click(30, box.y + box.height / 2);
  await expect(page.locator("output")).toHaveText(/\d+/);
});

test(
  "breaks between words beside a long text at the end, and never in one",
  engines,
  async ({ page }) => {
    await open(page, "Narrow");
    const seen = await page.locator("[data-slot=day-heading-text]").evaluateAll((headings) =>
      headings.map((heading) => {
        const words =
          heading.querySelector("[data-slot=day-heading-day]")?.firstChild ?? heading.firstChild;
        const range = document.createRange();
        range.setStart(words as Text, 0);
        range.setEnd(words as Text, "Donnerstag,".length);
        return range.getClientRects().length;
      }),
    );
    expect(seen).toEqual([1, 1, 1]);
    const over = await page.locator("#list").evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(over).toBe(0);
  },
);
