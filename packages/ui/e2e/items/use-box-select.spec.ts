import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-box-select");

/** Draws in px from the corner of the area, and leaves the button down. */
async function draw(page: Page, from: [number, number], to: [number, number]) {
  const box = await page.getByTestId("area").boundingBox();
  if (!box) throw new Error("No area");
  await page.mouse.move(box.x + from[0], box.y + from[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + to[0], box.y + to[1], { steps: 5 });
  return box;
}

const chosen = (page: Page) => expect(page.locator("output"));

test("chooses what the box touches, and draws it where the pointer went @engines", async ({
  page,
}) => {
  await open(page, "Page");
  const area = await draw(page, [20, 20], [160, 90]);
  await chosen(page).toHaveText("1 2");
  const box = await page.getByTestId("box").boundingBox();
  expect(box?.x).toBeCloseTo(area.x + 20, 0);
  expect(box?.y).toBeCloseTo(area.y + 20, 0);
  expect(box?.width).toBeCloseTo(140, 0);
  expect(box?.height).toBeCloseTo(70, 0);
  await page.mouse.up();
  await expect(page.getByTestId("box")).toHaveCount(0);
  await expect(page.locator("p")).toHaveText("ended");
  await page.mouse.click(area.x + 20, area.y + 20);
  await chosen(page).toHaveText("");
});

test("scrolls along at the edge, and keeps the beginning of the box @engines", async ({ page }) => {
  await open(page, "Page");
  await draw(page, [20, 20], [60, 300]);
  // The pointer rests, and the area goes on to its end. All of the first column is inside.
  await expect
    .poll(() => page.getByTestId("area").evaluate((area) => area.scrollTop), { timeout: 10_000 })
    .toBeGreaterThan(700);
  await chosen(page).toHaveText("1 5 9 13 17 21 25 29 33 37");
  await page.mouse.move(0, 0);
  await page.mouse.up();
});

test("goes the right way from right to left @engines", async ({ page }) => {
  await open(page, "Rtl");
  const area = await page.getByTestId("area").boundingBox();
  if (!area) throw new Error("No area");
  // The first file stands at the right side. The bar that scrolls may stand at either.
  const first = await page.locator("[data-id='1']").boundingBox();
  if (!first) throw new Error("No file");
  const from: [number, number] = [first.x + first.width + 15 - area.x, first.y - 15 - area.y];
  await draw(page, from, [first.x + 20 - area.x, first.y + 20 - area.y]);
  await chosen(page).toHaveText("1");
  const box = await page.getByTestId("box").boundingBox();
  expect(box?.x).toBeCloseTo(first.x + 20, 0);
  expect(box?.width).toBeCloseTo(first.width - 5, 0);
  await page.mouse.move(area.x + 12, first.y + 20);
  await expect
    .poll(() => page.getByTestId("area").evaluate((area) => area.scrollLeft))
    .toBeLessThan(-90);
  await expect(page.locator("output")).toHaveText("1 2 3 4");
  await page.keyboard.press("Escape");
  await expect(page.locator("p")).toHaveText("canceled");
});

test("scrolls what is around it downwards, and itself sideways @engines", async ({ page }) => {
  await open(page, "Nested");
  await draw(page, [20, 20], [300, 290]);
  const places = () =>
    page.evaluate(() =>
      ["around", "area"].map((id) => {
        const { scrollTop, scrollLeft } = document.querySelector(
          `[data-testid=${id}]`,
        ) as HTMLElement;
        return id === "around" ? scrollTop : scrollLeft;
      }),
    );
  await expect.poll(async () => (await places())[0]).toBeGreaterThan(200);
  await expect.poll(async () => (await places())[1]).toBeGreaterThan(50);
  await page.mouse.up();
});

test("scrolls the page where nothing else scrolls, there and back @engines", async ({ page }) => {
  await open(page, "Tall");
  const { height } = page.viewportSize() ?? { height: 0 };
  const area = await draw(page, [20, 20], [70, height - 40]);
  const scrolled = () => page.evaluate(() => window.scrollY);
  expect(await scrolled()).toBe(0);
  await page.mouse.move(area.x + 70, height - 5);
  await expect.poll(scrolled).toBeGreaterThan(200);
  // The box still begins where the button went down.
  await expect(page.locator("output")).toHaveText(/^1 5 9 13/);
  await page.mouse.move(area.x + 70, 5);
  await expect.poll(scrolled).toBe(0);
  await page.mouse.up();
});
