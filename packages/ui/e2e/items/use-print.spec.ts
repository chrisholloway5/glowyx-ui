import { expect, type Page, test } from "@playwright/test";
import type { UsePrintOptions } from "../../src/hooks/use-print.js";
import { pagesWith } from "../../test/pdf.js";
import { fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/use-print.fixture");
const tag = "@engines";

const print = (page: Page, name: string, options: UsePrintOptions = {}) =>
  page.evaluate(([name, options]) => window.printPart(name, options), [name, options] as const);

/** The words on paper, and nothing of what is hidden. */
const words = (page: Page) =>
  page.evaluate(() => {
    const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen: string[] = [];
    while (all.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(all.currentNode);
      const { width, height } = range.getBoundingClientRect();
      if (width * height > 0) seen.push(all.currentNode.nodeValue?.trim() ?? "");
    }
    return seen.filter(Boolean);
  });

test("only the element is on paper, at the top of the sheet", { tag }, async ({ page }) => {
  await open(page);
  await page.getByLabel("Name").fill("Ada");
  await print(page, "label");
  await expect(page.getByTestId("menu")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  expect(await words(page)).toEqual(["A label"]);
  await expect(page.getByLabel("Name")).toHaveValue("Ada");
  await expect(page.getByTestId("canvas")).toBeVisible();
  await expect(page.getByTestId("label")).toHaveCSS("font-size", "30px");
  const box = await page.getByTestId("label").boundingBox();
  expect(box).toMatchObject({ x: 0, y: 0 });
  await page.keyboard.press("Shift");
  await expect(page.getByTestId("menu")).toBeVisible();
  expect(await page.locator("[data-glowyx-print]").count()).toBe(0);
});

test("a long list in boxes that scroll runs over several sheets", async ({ page, browserName }) => {
  needs("sheets of paper", browserName);
  await open(page);
  await print(page, "list");
  const pdf = await page.pdf({ format: "A4" });
  expect(pagesWith(pdf, "#1010a0"), "its rows").toEqual([1, 2, 3]);
  expect(pagesWith(pdf, "#10a010"), "the last").toEqual([3]);
  expect(pagesWith(pdf, "#a01010"), "the rest of the page").toEqual([]);
});

test("a dark page prints light, and is dark again", { tag }, async ({ page }) => {
  await open(page, { dark: true });
  const color = () =>
    page.getByTestId("label").evaluate((element) => getComputedStyle(element).color);
  const dark = await color();
  const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
  // As some theme switches do beside the class.
  await page.evaluate(() => document.documentElement.style.setProperty("color-scheme", "dark"));
  await print(page, "label", { light: false });
  expect(await color()).toBe(dark);
  await print(page, "label");
  await page.emulateMedia({ media: "print" });
  expect(await color()).not.toBe(dark);
  expect(await scheme()).toBe("light");
  await page.keyboard.press("Shift");
  expect(await color()).toBe(dark);
});

test("prints from inside a dialog", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await print(page, "ticket");
  await page.emulateMedia({ media: "print" });
  expect(await words(page)).toEqual(["Seat 12"]);
  // The dialog may still be on its way up.
  await expect.poll(() => page.getByTestId("ticket").boundingBox()).toMatchObject({ x: 0, y: 0 });
});

/** The width and height of each sheet, in points. */
const sheetsOf = async (page: Page) => {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  return Array.from(pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g), (match) =>
    match.slice(1).map(Number),
  );
};

test("an auto sheet is as long as the element, and the page stays where it was", async ({
  page,
  browserName,
}) => {
  needs("sheets of paper", browserName);
  await open(page);
  const scroller = page.locator("#scroller");
  await scroller.evaluate((element) => element.scrollTo(0, 150));
  await print(page, "label", { page: "80mm auto", margin: "3mm" });
  expect(await scroller.evaluate((element) => element.scrollTop)).toBe(150);
  const sheets = await sheetsOf(page);
  expect(sheets).toHaveLength(1);
  // In points: 80mm, and 300px of text, a row with the canvas and two margins.
  expect(sheets[0]?.[0]).toBeCloseTo(226.8, 0);
  expect(sheets[0]?.[1]).toBeGreaterThan(285);
  expect(sheets[0]?.[1]).toBeLessThan(340);
});

test("an auto sheet fits what is hidden on the screen", async ({ page, browserName }) => {
  needs("sheets of paper", browserName);
  await open(page);
  await print(page, "paper", { page: "80mm auto" });
  await expect(page.getByTestId("paper")).toBeHidden();
  const sheets = await sheetsOf(page);
  expect(sheets).toHaveLength(1);
  // 300px are 225 points.
  expect(sheets[0]?.[1]).toBeCloseTo(226, -1);
});
