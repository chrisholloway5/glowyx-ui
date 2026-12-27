import { expect, type Page, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { needs } from "./engines.js";
import { openPiece } from "./page.js";

const tag = "@engines";
const show = { id: "contact-project", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page, name: string) => page.getByLabel(name, { exact: true });
const message = (page: Page) => page.getByLabel("What is it for, and where does it go?");

const fill = async (page: Page) => {
  await page.getByText("A shop front").click();
  await message(page).fill("A bakery on a corner.");
  await box(page, "Name").fill("Ines Varga");
  await box(page, "Email").fill("ines@kelpworth.example");
};

test("leads from the list of what is missing to each question", { tag }, async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show);
    await page.getByText("By a certain month").click();
    await button(page, "Send the enquiry").click();
    const summary = page.locator("[data-slot=error-summary]");
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link")).toHaveCount(5);
    const line = page.getByText("0 of 4 filled in");
    for (const [link, target] of [
      ["Write a sentence or two about the work.", message(page)],
      ["Enter your email address.", box(page, "Email")],
      ["Choose at least one thing that you need.", page.getByRole("checkbox").first()],
    ] as const) {
      await summary.getByRole("link", { name: link }).click();
      await expect(target).toBeFocused();
      await expect(target).toBeInViewport();
      if (width < 672) {
        const [top, bottom] = [await target.boundingBox(), await line.boundingBox()];
        expect(top?.y, link).toBeGreaterThan((bottom?.y ?? 0) + (bottom?.height ?? 0));
      }
    }
  }
});

test("keeps the line of a phone at the top of the window, above no focused field", {
  tag,
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await openPiece(page, show);
  await fill(page);
  const line = page.getByText("of 4 filled in");
  await page.getByLabel("Firm").focus();
  // The last part counts once it is left.
  await expect(line).toHaveText("2 of 4 filled in");
  await expect(line).toBeInViewport();
  expect((await line.boundingBox())?.y).toBeLessThan(40);
  await expect(line.locator("xpath=ancestor-or-self::*[@aria-live or @role='status']")).toHaveCount(
    0,
  );
  // Back up through the form: what has the focus is never under the line.
  for (let step = 0; step < 9; step++) {
    await page.keyboard.press("Shift+Tab");
    const isCovered = await page.evaluate(() => {
      const { left, top, width, height } = (
        document.activeElement as Element
      ).getBoundingClientRect();
      const [x, y] = [left + width / 2, top + Math.min(height / 2, 12)];
      const above = document.elementFromPoint(x, y);
      return above?.closest(".sticky") !== null;
    });
    expect(isCovered, `step ${step}`).toBe(false);
  }
  await expect(line).toHaveText("3 of 4 filled in");
});

test("offers after a reload what was begun, and fills in nothing by itself", {
  tag,
}, async ({ page }) => {
  await openPiece(page, show);
  await fill(page);
  await page.getByText("I don't know yet").last().click();
  await expect(page.getByText("Kept in this browser for a week")).toBeVisible();
  await page.reload();
  await expect(page.getByText("You began an enquiry here")).toBeVisible();
  await expect(message(page)).toHaveValue("");
  await button(page, "Go on with it").click();
  await expect(message(page)).toHaveValue("A bakery on a corner.");
  await expect(page.getByRole("checkbox", { name: "A shop front" })).toBeChecked();
  // The first part with something left to answer: the time was never asked about.
  await expect(page.getByRole("radio", { name: "As soon as you can" })).toBeFocused();
  await expect(box(page, "Name")).toHaveValue("");
});

test("shows the answer where the form began", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await fill(page);
  await button(page, "Send the enquiry").click();
  const title = page.getByRole("heading", { name: "I have your enquiry", level: 3 });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await expect(page.getByText("nothing was sent")).toBeVisible();
});

test("prints the enquiry alone", async ({ page, browserName }) => {
  needs("sheets of paper", browserName);
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await fill(page);
  await button(page, "Send the enquiry").click();
  // What is coloured below has to be there.
  await expect(page.getByRole("heading", { name: "I have your enquiry", level: 3 })).toBeVisible();
  // The dialog of a browser without a window never comes, so the paper is taken while it would be open.
  await page.evaluate(() => {
    window.print = () => {};
    for (const [text, color] of [
      ["A bakery on a corner.", "rgb(16, 1, 160)"],
      ["What happens next", "rgb(16, 2, 160)"],
      ["I have your enquiry", "rgb(16, 3, 160)"],
    ]) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const { parentElement, textContent } = walker.currentNode;
        if (textContent?.trim() === text)
          parentElement?.style.setProperty("color", color ?? "", "important");
      }
    }
  });
  await button(page, "Print it").click();
  const pdf = await page.pdf({ format: "A4" });
  expect(pagesWith(pdf, "#1001a0")).toEqual([1]);
  expect(pagesWith(pdf, "#1002a0")).toEqual([]);
  expect(pagesWith(pdf, "#1003a0")).toEqual([]);
});

test("begins again at the first question", { tag }, async ({ page }) => {
  await openPiece(page, show);
  await fill(page);
  await button(page, "Send the enquiry").click();
  await button(page, "Send another").click();
  await expect(page.getByRole("checkbox").first()).toBeFocused();
  await expect(message(page)).toHaveValue("");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
});
