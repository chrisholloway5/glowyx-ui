import { expect, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "bento-gallery", show: "block" }, { props });
const tiles = (page: Page) => page.locator("[data-slot=bento-tile]");

const white = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    src: `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" id="p${index}"><path fill="#fff" d="M0 0h1200v800H0z"/></svg>`,
    )}`,
    alt: `Picture ${index + 1}`,
    width: 1200,
    height: 800,
    caption:
      index % 2 ? "Short" : "A caption that is so long that it takes two lines, or even three",
  }));

test("closes to a rectangle, and goes on from left to right and down as the page does", {
  tag,
}, async ({ page }) => {
  for (const width of [1280, 800, 390, 250]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const { boxes, whole, gap } = await tiles(page).evaluateAll((all) => {
      const boxOf = (el: Element) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return { left, top, width, height };
      };
      const grid = all[0]?.parentElement as Element;
      return {
        boxes: all.map(boxOf),
        whole: boxOf(grid),
        gap: Number.parseFloat(getComputedStyle(grid).columnGap),
      };
    });
    const areaOf = (box: { width: number; height: number }) =>
      (box.width + gap) * (box.height + gap);
    const filled = boxes.reduce((sum, box) => sum + areaOf(box), 0);
    expect(filled / areaOf(whole), `${width} px`).toBeCloseTo(1, 2);
    const inOrder = [...boxes].sort((a, b) => a.top - b.top || a.left - b.left);
    expect(boxes, `${width} px`).toEqual(inOrder);
  }
});

test("opens at the picture that was pressed, and brings the focus back to it", {
  tag,
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const boat = page.getByRole("link", { name: /rowing boat/ });
  await boat.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "The house in pictures" });
  await expect(dialog.getByText("5 of 8")).toBeVisible();
  await expect(dialog.getByText("The boat belongs to whoever is up first")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(boat).toBeFocused();
});

test("keeps its captions readable on white pictures, and there when a picture is not", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, { pictures: white(4) });
  const captions = page.getByText(/^(Short|A caption)/);
  await expect(captions).toHaveCount(4);
  for (const caption of await captions.all())
    expect(await leastContrast(page, caption)).toBeGreaterThan(4.5);
  await open(page, { pictures: [{ ...white(1)[0], src: "/not-there.jpg", caption: "The attic" }] });
  await expect(page.getByRole("link", { name: "Picture 1 The attic" })).toBeVisible();
  await expect(page.getByText("The attic")).toBeVisible();
});
