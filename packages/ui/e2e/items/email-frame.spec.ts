import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/email-frame.fixture");

/** Opens the mail as it is sent, as a mail program does: without our stylesheet and without a script. */
async function openMail(page: Page, dir: "ltr" | "rtl" = "ltr") {
  await openPage(page);
  const html = await page.getByRole("textbox", { name: dir, exact: true }).inputValue();
  await page.setContent(html);
  await expect(page.getByRole("heading", { name: "Your bread is on its way" })).toBeVisible();
}
const box = async (page: Page, words: string) => {
  const found = await page.getByText(words, { exact: true }).boundingBox();
  if (!found) throw new Error(`${words} isn't there`);
  return found;
};

test("what is sent fits a narrow phone, with a long address and a blocked picture in it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openMail(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // The preview line is for the list of mails.
  await expect(page.getByText("It arrives on Friday.")).toBeHidden();
});

test("on a wide screen it is a card of 600px in the middle, and the foot stands below it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await openMail(page);
  const picture = await page.getByRole("img", { name: "A loaf" }).boundingBox();
  // The card's edge takes a pixel on each side.
  expect(picture?.width).toBe(598);
  expect(picture?.height).toBe(299);
  expect(picture?.x).toBe(201);
  const name = page.getByText("Alder Bakery");
  const foot = await name.boundingBox();
  expect(foot?.y).toBeGreaterThan((await box(page, "See your order")).y + 40);
  await expect(name).toHaveCSS("text-align", "center");
});

test("a blocked picture keeps its place", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await openMail(page);
  const blocked = await page.getByRole("img", { name: /that a program blocks/ }).boundingBox();
  // 600px without the card's two edges and the 28px at its sides.
  expect(blocked?.width).toBe(542);
  expect(blocked?.height).toBe(271);
});

test("the words of a blocked logo and of a blocked icon aren't cut off", async ({
  page,
  browserName,
}) => {
  await openMail(page);
  const size = async (name: string) => page.getByRole("img", { name }).boundingBox();
  // Two lines of 23px, in a place for a logo of 32px. WebKit writes the words of a picture in one line, whatever its CSS.
  if (browserName !== "webkit") {
    expect((await size("The Alder Street Bakery"))?.height).toBe(46);
  }
  expect((await size("Photogram"))?.width).toBeGreaterThan(60);
  // One that is there has the height of its line, and its own shape.
  expect(await size("Fernbook")).toMatchObject({ width: 48, height: 24 });
});

test("in the dark it has its other colours and its other picture", {
  tag: "@engines",
}, async ({ page }) => {
  await openMail(page);
  const heading = page.getByRole("heading");
  const loaf = page.getByRole("img", { name: "A loaf" });
  await expect(heading).toHaveCSS("color", "rgb(13, 17, 27)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(238, 240, 244)");
  await expect(loaf).toHaveCount(1);
  await expect(loaf).toHaveAttribute("src", /8a6238/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(heading).toHaveCSS("color", "rgb(244, 245, 248)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(9, 11, 15)");
  await expect(loaf).toHaveCount(1);
  await expect(loaf).toHaveAttribute("src", /e8d9c3/);
});

test("from right to left its text and its points begin at the right", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await openMail(page, "rtl");
  const link = await box(page, "See your order");
  // The card ends at 800, and its section has 28px at the side.
  expect(Math.abs(link.x + link.width - 771)).toBeLessThanOrEqual(1);
  const point = page.getByRole("listitem");
  const item = await point.boundingBox();
  expect((item?.x ?? 0) + (item?.width ?? 0)).toBe(747);
});
