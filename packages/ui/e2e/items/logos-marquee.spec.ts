import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "logos-marquee", show: "block" }, { props });

/** Where the first mark of each row is. */
const places = (page: Page) =>
  page
    .getByRole("list")
    .evaluateAll((rows) =>
      rows.map((row) => row.querySelector("[role=listitem]")?.getBoundingClientRect().x ?? 0),
    );
/** How far each row goes in a third of a second. */
async function paces(page: Page) {
  const before = await places(page);
  await page.waitForTimeout(350);
  const after = await places(page);
  return after.map((one, at) => one - (before[at] ?? 0));
}

test("two rows glide apart, and one button stops both", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(page, { rows: 2 });
  await expect
    .poll(async () => {
      const [first = 0, second = 0] = await paces(page);
      return first < -2 && second > 2;
    })
    .toBe(true);
  await page.getByRole("button", { name: "Stop the moving marks" }).click();
  await expect.poll(() => paces(page)).toEqual([0, 0]);
  await page.getByRole("button", { name: "Let the marks move again" }).click();
  await page.mouse.move(5, 5);
  await expect.poll(async () => (await paces(page))[0] ?? 0).toBeLessThan(-2);
});

test("with reduced motion all marks are there at once, and no button", { tag }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    expect(await paces(page)).toEqual([0]);
    await expect(page.getByRole("button")).toHaveCount(0);
    const boxes = await page.getByRole("listitem").evaluateAll((marks) =>
      marks.map((mark) => {
        const { left, right } = mark.getBoundingClientRect();
        return left >= 0 && right <= innerWidth;
      }),
    );
    expect(boxes, `${width} px`).toEqual(Array(10).fill(true));
  }
});

test("the lines run from edge to edge, or as far as the text", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 600 });
  const line = page.getByRole("list");
  await open(page);
  expect(await line.boundingBox()).toMatchObject({ x: 0, width: 1600 });
  await open(page, { bleed: false });
  const words = await page.getByText("They let us move their walls").boundingBox();
  const box = await line.boundingBox();
  expect(box?.x).toBe(words?.x);
  expect(box?.width).toBe(1152);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1600);
});

test("fewer than five marks stand in line with the text", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 600 });
  const logos = ["Osterfen", "Kelpworth", "Holmquay"].map((name) => ({ name, logo: name }));
  await open(page, { logos });
  const words = await page.getByText("They let us move their walls").boundingBox();
  const mark = await page.getByText("Osterfen").boundingBox();
  expect(Math.abs((mark?.x ?? 0) - (words?.x ?? 99))).toBeLessThan(1);
  await expect(page.getByRole("button")).toHaveCount(0);
});
