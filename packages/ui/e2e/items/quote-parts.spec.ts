import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("quote-parts");

test("ends the cards of a row on one line, whatever their words", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Row");
  const figures = page.getByRole("figure");
  await expect(figures).toHaveCount(3);
  const heights = await figures.evaluateAll((all) =>
    all.map((figure) => {
      const caption = figure.querySelector("figcaption")?.getBoundingClientRect();
      const words = figure.querySelector("blockquote")?.getBoundingClientRect();
      return {
        figure: figure.getBoundingClientRect().bottom,
        caption: caption?.bottom ?? 0,
        apart: (caption?.top ?? 0) - (words?.bottom ?? 0),
      };
    }),
  );
  for (const { figure, caption, apart } of heights) {
    expect(figure).toBeCloseTo(heights[0]?.figure ?? 0, 0);
    expect(caption).toBeCloseTo(heights[0]?.caption ?? 0, 0);
    expect(apart).toBeGreaterThan(18);
  }
});

test("offers the rest of a long quote, and nothing under one that fits", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Cut");
  const more = page.getByRole("button", { name: "Read more of the quote by Customer long" });
  await expect(more).toBeVisible();
  await expect(page.getByTestId("short").getByRole("button")).toHaveCount(0);
  const text = page.getByTestId("long").locator("blockquote");
  const cut = page.getByTestId("long").locator("[data-slot=show-more-content]");
  const height = async () => (await cut.boundingBox())?.height ?? 0;
  const before = await height();
  expect(before).toBeLessThan(120);
  await more.focus();
  await page.keyboard.press("Enter");
  const less = page.getByRole("button", { name: "Show less of the quote by Customer long" });
  await expect(less).toHaveAttribute("aria-expanded", "true");
  // It opens little by little, and at the end holds all of the words.
  const whole = (await text.boundingBox())?.height ?? 0;
  expect(whole).toBeGreaterThan(before * 2);
  await expect.poll(height).toBeGreaterThanOrEqual(whole - 1);
  await page.keyboard.press("Enter");
  await expect(more).toBeFocused();
  await expect.poll(height).toBeLessThan(before + 1);
});

test("runs a quote in another language its own way", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Names");
  const arabic = page.getByTestId("arabic").locator("blockquote");
  expect(await arabic.evaluate((element) => getComputedStyle(element).direction)).toBe("rtl");
  // The rest of the figure is in the language of the page.
  const caption = page.getByTestId("arabic").locator("figcaption");
  expect(await caption.evaluate((element) => getComputedStyle(element).direction)).toBe("ltr");
});

test("breaks names that are wider than their column", async ({ page }) => {
  await open(page, "Names");
  const figure = page.getByTestId("wide");
  const outside = await figure.evaluate((element) => {
    const { right } = element.getBoundingClientRect();
    return Array.from(element.querySelectorAll("*"))
      .filter((each) => each.getBoundingClientRect().right > right + 0.5)
      .map((each) => each.getAttribute("data-slot"));
  });
  expect(outside).toEqual([]);
  expect((await figure.boundingBox())?.width).toBe(200);
  const portrait = await figure.locator("[data-slot=person-media]").boundingBox();
  expect(portrait?.width).toBe(40);
  expect(portrait?.height).toBe(40);
});
