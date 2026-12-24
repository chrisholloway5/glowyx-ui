import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/menu-close-icon.fixture");

/** Both ends of each line, in units of the icon's grid from its left and top edge, rounded to a half. */
const ends = (icon: Locator) =>
  icon.evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    return Array.from(svg.querySelectorAll("path"), (path) => {
      const matrix = path.getScreenCTM();
      const shown = Number.parseFloat(getComputedStyle(path).strokeDasharray) || 16;
      return [0, Math.min(shown, 16)].map((length) => {
        const point = path.getPointAtLength(length).matrixTransform(matrix ?? undefined);
        const grid = (px: number) => Math.round((px / box.width) * 48) / 2;
        return [grid(point.x - box.left), grid(point.y - box.top)];
      });
    });
  });

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

const menu = [
  [
    [4, 7],
    [20, 7],
  ],
  [
    [4, 12],
    [20, 12],
  ],
  [
    [4, 17],
    [20, 17],
  ],
];
const cross = [
  [
    [6.5, 6.5],
    [17.5, 17.5],
  ],
  [
    [6.5, 17.5],
    [17.5, 6.5],
  ],
];

test("follows the trigger of a Drawer without props, and stays still when the page opens", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const icon = page.getByTestId("in-a-drawer");
  expect(await ends(icon)).toEqual(menu);
  await page.getByRole("button", { name: "Pages" }).click();
  await expect(page.getByRole("dialog", { name: "Pages" })).toBeVisible();
  await settled(page);
  const [first, , last] = await ends(icon);
  expect([first, last]).toEqual(cross);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await settled(page);
  expect(await ends(icon)).toEqual(menu);
});

test("is left alone by an expanded tree item around its button", async ({ page }) => {
  await open(page);
  expect(await ends(page.getByTestId("in-a-tree"))).toEqual(menu);
});

test("becomes a cross, an arrow and a chevron, from three lines or two", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await ends(page.getByTestId("cross-2"))).toEqual([
    [
      [4, 9],
      [20, 9],
    ],
    [
      [4, 15],
      [14, 15],
    ],
  ]);
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  expect(await ends(page.getByTestId("cross-2"))).toEqual(cross);
  for (const id of ["arrow", "arrow-2"]) {
    expect(await ends(page.getByTestId(id)), id).toEqual([
      [
        [4, 12],
        [10, 6],
      ],
      [
        [4, 12],
        [20, 12],
      ],
      [
        [4, 12],
        [10, 18],
      ],
    ]);
  }
  const chevron = await ends(page.getByTestId("chevron-2"));
  expect(chevron).toEqual([
    [
      [18, 9],
      [12, 15],
    ],
    [
      [6, 9],
      [12, 15],
    ],
  ]);
  const three = await ends(page.getByTestId("chevron"));
  expect([three[0], three[2]]).toEqual(chevron);
});

test("the arrow points the other way from right to left, and the short line changes sides", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { dir: "rtl" });
  expect((await ends(page.getByTestId("cross-2")))[1]).toEqual([
    [20, 15],
    [10, 15],
  ]);
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  expect((await ends(page.getByTestId("arrow")))[0]).toEqual([
    [20, 12],
    [14, 6],
  ]);
});

test("turns back from where it is when it is interrupted", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // So slow that a frame, also a late one, moves the line by a fraction of a unit only.
  const slow = await page.addStyleTag({ content: "path{transition-duration:20s!important}" });
  const icon = page.getByTestId("cross");
  // Pressed from the page's own script, so that nothing comes between a press and a look.
  const places = await icon.evaluate(async (svg) => {
    const line = svg.querySelector("path");
    const button = Array.from(document.querySelectorAll("button")).find(
      ({ textContent }) => textContent === "Switch",
    );
    if (!line || !button) throw new Error("no line or no button");
    const place = () => Number.parseFloat(getComputedStyle(line).translate.split(" ")[1] ?? "0");
    button.click();
    while (place() < -4) await new Promise(requestAnimationFrame);
    const before = place();
    button.click();
    await new Promise(requestAnimationFrame);
    if (!svg.hasAttribute("data-off")) throw new Error("not switched yet");
    return [before, place()];
  });
  expect(places[0]).toBeLessThan(-2);
  expect(Math.abs((places[1] ?? 0) - (places[0] ?? 0))).toBeLessThan(0.5);
  await slow.evaluate((style) => (style as HTMLStyleElement).remove());
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.finish();
  });
  expect(await ends(icon)).toEqual(menu);
});

test("a Button sizes it until it has a size of its own, and it grows with the text", async ({
  page,
}) => {
  await open(page);
  const width = (id: string) =>
    page.getByTestId(id).evaluate((svg) => svg.getBoundingClientRect().width);
  const sizes = { alone: 20, "in-a-button": 16, sized: 24, number: 30, class: 20 };
  for (const [id, px] of Object.entries(sizes)) expect(await width(id), id).toBe(px);
  await page.addStyleTag({ content: "html{font-size:200%}" });
  for (const [id, px] of Object.entries(sizes)) expect(await width(id), id).toBe(px * 2);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Switch" }).click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await ends(page.getByTestId("cross-2"))).toEqual(cross);
  });
});
