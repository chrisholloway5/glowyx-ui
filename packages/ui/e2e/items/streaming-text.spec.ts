import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("streaming-text");

/** Pressed by a script, which leaves a selection alone. */
const more = (page: Page) =>
  page.getByRole("button", { name: "More" }).evaluate((button: HTMLElement) => button.click());

/** The words that have a caret drawn behind them. */
const caretBehind = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-slot=streaming-text] *")]
      .filter((element) => {
        const { content, display } = getComputedStyle(element, "::after");
        return display === "inline-block" && content !== "none";
      })
      .map((element) => element.textContent),
  );

test("a selection stays while its paragraph grows", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Plain");
  const words = page.getByText("The ferry leaves");
  await words.dblclick({ position: { x: 60, y: 15 } });
  const selected = () => page.evaluate(() => String(getSelection()).trim());
  expect(await selected()).toBe("ferry");
  await more(page);
  await expect(page.getByText("The ferry leaves at ten past eight.")).toBeVisible();
  await more(page);
  await expect(page.getByText("Be there early")).toBeVisible();
  expect(await selected()).toBe("ferry");
});

test("the caret goes from block to block with the last words, and is gone at the end", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Engine");
  await expect.poll(() => caretBehind(page)).toEqual(["Bring warm"]);
  await more(page);
  await expect.poll(() => caretBehind(page)).toEqual(["Bring warm clothes."]);
  // In the point whose first word is still to come.
  await more(page);
  await expect.poll(() => caretBehind(page)).toEqual([""]);
  await more(page);
  await expect.poll(() => caretBehind(page)).toEqual(["gloves"]);
  await more(page);
  await expect.poll(() => caretBehind(page)).toEqual([]);
});

test("the caret stands behind words that run from right to left", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Arabic");
  await expect.poll(() => caretBehind(page)).toEqual(["تغادر العبارة"]);
  // The words begin at the right of the box, and the caret's side is where they end.
  const p = page.locator("p");
  expect(await p.evaluate((element) => getComputedStyle(element).direction)).toBe("rtl");
});

test("new letters fade in, in the colour of their words, and leave nothing behind", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  const young = () =>
    page.evaluate(() => {
      const all = CSS.highlights as unknown as Map<string, Set<unknown>>;
      return [...all.values()].reduce((sum, ranges) => sum + ranges.size, 0);
    });
  expect(await young()).toBe(0);
  await page.evaluate(() => {
    const colors: string[] = [];
    Object.assign(window, { colors });
    const words = document.querySelector("p") as HTMLElement;
    const look = () => {
      const all = CSS.highlights as unknown as Map<string, Set<unknown>>;
      if (all.get("glowyx-fade-0")?.size) {
        colors.push(getComputedStyle(words, "::highlight(glowyx-fade-0)").color);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await more(page);
  await expect(page.getByText("The ferry leaves at ten past eight.")).toBeVisible();
  await expect.poll(young).toBe(0);
  const colors = await page.evaluate(() => (window as unknown as { colors: string[] }).colors);
  expect(colors.length).toBeGreaterThan(0);
  // The red of the scene at 40%, and no black.
  for (const color of colors) expect(color).toMatch(/^oklab\(0\.5\d* 0\.1\d* 0\.1\d* \/ 0\.4\)$/);
  expect(await page.locator("p").getAttribute("style")).toBeFalsy();
});
