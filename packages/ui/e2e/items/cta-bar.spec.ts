import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "cta-bar", show: "block" };

/** The words, the first line of the title and the first button, from the top of the row. */
async function places(page: Page) {
  return page.locator("section").evaluate((section) => {
    const title = section.querySelector("h2") as HTMLElement;
    const words = (title.parentElement as HTMLElement).getBoundingClientRect();
    const button = (section.querySelector("a") as HTMLElement).getBoundingClientRect();
    const line = Number.parseFloat(getComputedStyle(title).lineHeight);
    const middle = (from: number, height: number) => Math.round(from - words.top + height / 2);
    return {
      words: middle(words.top, words.height),
      firstLine: middle(title.getBoundingClientRect().top, line),
      button: middle(button.top, button.height),
      below: Math.round(button.top - words.bottom),
    };
  });
}

test("has the buttons in the middle of short words, and at the first line of long ones", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show);
  const short = await places(page);
  expect(Math.abs(short.button - short.words)).toBeLessThanOrEqual(1);

  const title = "The hall is booked and the doors open in a week. ".repeat(3);
  for (const props of [{ title }, { title, description: null }]) {
    await openPiece(page, show, { props });
    const long = await places(page);
    expect(Math.abs(long.button - long.firstLine)).toBeLessThanOrEqual(6);
    expect(long.words).toBeGreaterThan(long.button + 20);
  }

  await openPiece(page, show, { props: { description: null } });
  const alone = await places(page);
  expect(Math.abs(alone.button - alone.firstLine)).toBeLessThanOrEqual(1);
});

test("puts the buttons below the words by the room it has, not by the window's", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show);
  expect((await places(page)).below).toBeLessThan(0);
  // As in the middle of a page with something at its side.
  await page.locator("section").evaluate((section) => {
    (section as HTMLElement).style.width = "40rem";
  });
  expect((await places(page)).below).toBe(24);
});

test("never breaks the words of a button on a wide page", async ({ page }) => {
  const label = "Talk to somebody who has done this before";
  const props = { action: { label, href: "#a" }, secondAction: { label, href: "#b" } };
  for (const width of [700, 900, 1100, 1280]) {
    await page.setViewportSize({ width, height: 600 });
    await openPiece(page, show, { props });
    for (const button of await page.getByRole("link", { name: label }).all()) {
      expect((await button.boundingBox())?.height, `at ${width}`).toBe(44);
    }
  }
});

test("dials the number, and keeps its order from right to left", async ({ page }) => {
  await openPiece(page, show, { dir: "rtl" });
  const number = page.getByRole("link", { name: "(212) 555-0142" });
  await expect(number).toHaveAttribute("href", "tel:+12125550142");
  const [first, last] = await number.locator("bdi").evaluate((bdi) => {
    const text = bdi.firstChild as Text;
    return [1, text.length - 1].map((at) => {
      const range = document.createRange();
      range.setStart(text, at);
      range.setEnd(text, at + 1);
      return range.getBoundingClientRect().left;
    });
  });
  expect(first).toBeLessThan(last as number);
});
