import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "questions-split", show: "block" };
const ids = [
  "middle-of-the-year",
  "receipts",
  "price",
  "tax-return",
  "who-sees",
  "mistake",
  "leave",
];

test("keeps the person in view beside open answers, and ends with them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await openPiece(page, show, { props: { defaultOpen: ids } });
  // Something below it, so that there is a way to scroll.
  await page.addStyleTag({ content: "body::after{content:'';display:block;height:1500px}" });
  const button = page.getByRole("link", { name: "Write to Marta" });
  const list = page.locator("[data-slot=question-list]");
  const ends = async () => {
    const [person, questions] = [await button.boundingBox(), await list.boundingBox()];
    const bottom = (box: typeof person) => (box?.y ?? 0) + (box?.height ?? 0);
    return { person: bottom(person), questions: bottom(questions) };
  };
  await page.evaluate(() => scrollTo(0, 420));
  await expect(button).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo(0, 1400));
  const { person, questions } = await ends();
  expect(person).toBeLessThanOrEqual(questions + 1);
});

test("doesn't hold them in a low window, where their end would be out of reach", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await openPiece(page, show, { props: { defaultOpen: ids } });
  const holder = page.getByRole("link", { name: "Write to Marta" }).locator("xpath=../../..");
  await expect(holder).toHaveCSS("position", "static");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(holder).toHaveCSS("position", "sticky");
});

test("has one column on a tablet, with the person at the end", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await openPiece(page, show);
  const top = async (part: string) => (await page.locator(part).boundingBox())?.y ?? 0;
  const list = await top("[data-slot=question-list]");
  expect(await top("[data-slot=section-title]")).toBeLessThan(list);
  expect(await top("a[href='#write']")).toBeGreaterThan(list);
});
