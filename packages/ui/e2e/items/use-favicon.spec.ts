import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-favicon");

// Green all over, and without a size of its own, as many drawings are.
const green = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M0 0h32v32H0z" fill="#00a000"/></svg>',
)}`;

const ask = (page: Page, options: Parameters<Window["ask"]>[0]) =>
  page.evaluate((options) => window.ask(options), options);

/** The colours of the icon in the tab at some places of its 64 px, as red, green, blue and opacity. */
const colors = (page: Page, ...places: [number, number][]) =>
  page.evaluate(async (places) => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    // Drawn by the hook, and not the one that a test puts there and nobody can read.
    if (!link?.href.startsWith("data:image/png;base64")) return [];
    const image = new Image();
    image.src = link.href;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context?.drawImage(image, 0, 0);
    return places.map(([x, y]) => [...(context?.getImageData(x, y, 1, 1).data ?? [])]);
  }, places);

/** Gives the page one icon, in place of the empty one that it opens with. */
const setIcon = (page: Page, href: string) =>
  page.evaluate((href) => {
    for (const link of document.querySelectorAll('link[rel="icon"]')) link.remove();
    const link = document.head.appendChild(document.createElement("link"));
    link.rel = "icon";
    link.href = href;
  }, href);

const isGreen = [0, 160, 0, 255];

test("draws a dot and a ring on the page's icon", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  await open(page, "Mark");
  // Firefox draws nothing for one without a size, and there the hook takes a letter.
  const sized = green.replace("viewBox", `${encodeURIComponent('width="32" height="32" ')}viewBox`);
  const icon = browserName === "firefox" ? sized : green;
  await setIcon(page, icon);

  await ask(page, { badge: true, color: "rgb(200, 0, 0)" });
  await expect
    .poll(() => colors(page, [49, 15], [4, 60], [32, 15]))
    .toEqual([[200, 0, 0, 255], isGreen, [0, 0, 0, 0]]);

  // A quarter: the right side is full, the left one only a trace.
  await ask(page, { progress: 0.3, color: "rgb(200, 0, 0)" });
  await expect
    .poll(async () => (await colors(page, [59, 32], [32, 32], [5, 32])).map((color) => color[3]))
    .toEqual([255, 255, expect.closeTo(77, -1)]);
  expect((await colors(page, [32, 32]))[0]).toEqual(isGreen);

  await ask(page, {});
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", icon);
});

test("takes the theme's colours, and a letter where the icon can't be read", async ({ page }) => {
  await open(page, "Mark");
  await page.evaluate(() => {
    document.title = "Inbox";
    console.warn = () => {};
  });
  await setIcon(page, "data:image/png,broken");
  await ask(page, { badge: 12 });
  await expect.poll(async () => (await colors(page, [6, 58])).length).toBe(1);
  const [corner, tile, badge] = await colors(page, [0, 63], [6, 50], [60, 21]);
  expect(corner?.[3]).toBe(0);
  // Primary is blue, destructive red.
  expect(tile?.[2]).toBeGreaterThan(tile?.[0] ?? 255);
  expect(badge?.[0]).toBeGreaterThan(badge?.[2] ?? 255);
});
