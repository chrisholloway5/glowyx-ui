import { expect, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage } from "./page.js";

const { open } = itemPage("image-cover");

const box = async (page: Page, cover: string, slot?: string) => {
  const root = page.getByTestId(cover);
  const found = await (slot ? root.locator(`[data-slot=${slot}]`) : root).boundingBox();
  if (!found) throw new Error(`${slot ?? "The root"} of ${cover} has no box`);
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};

const words = (page: Page) =>
  page.locator("[data-slot=image-cover-content] :is([data-slot=heading],[data-slot=text],a)");

const loaded = (page: Page, count: number) =>
  expect(page.locator("[data-slot=image][data-status=loaded]")).toHaveCount(count);

/** The least contrast of any word on the page, with what it says. */
async function expectReadable(page: Page) {
  const all = words(page);
  const said = await all.allTextContents();
  const found = await contrastNextToText(page, all, [0]);
  const poor = found.flatMap((contrast, i) =>
    contrast < 4.5 ? [`${contrast.toFixed(2)}: ${said[i]?.slice(0, 40)}`] : [],
  );
  expect(found.length).toBeGreaterThan(0);
  expect(poor).toEqual([]);
}

test.describe("readable", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 1280, height: 1600 } });

  for (const scene of ["Dark", "Light"])
    test(`whatever is on the picture, with every shade and place: ${scene}`, {
      tag: "@engines",
    }, async ({ page }) => {
      await open(page, scene);
      await loaded(page, 30);
      await expectReadable(page);
    });

  test("in the other mode of the page too", async ({ page }) => {
    await open(page, "Light", { dark: true });
    await loaded(page, 30);
    await expectReadable(page);
  });

  for (const dir of ["ltr", "rtl"] as const)
    test(`at the side of a wide picture, ${dir}`, { tag: "@engines" }, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1800 });
      await open(page, "Side", { dir });
      await loaded(page, 6);
      await expectReadable(page);
      for (const width of [540, 800, 1200])
        for (const scrim of ["gradient", "blur"]) {
          const [cover, shade] = [
            await box(page, `${scrim}-${width}`),
            await box(page, `${scrim}-${width}`, "image-cover-scrim"),
          ];
          // From the top to the bottom, on the side where a line begins, and never over all of it.
          expect(shade.height).toBeCloseTo(cover.height, 0);
          expect(shade.width).toBeLessThanOrEqual(cover.width * 0.75 + 1);
          if (dir === "ltr") expect(shade.x).toBeCloseTo(cover.x, 0);
          else expect(shade.right).toBeCloseTo(cover.right, 0);
        }
    });

  test("while the picture loads, and when it can't be shown", { tag: "@engines" }, async ({
    page,
  }) => {
    await page.route("**/never.jpg", () => undefined);
    await open(page, "Without");
    await page.waitForLoadState("load");
    await page.getByRole("button", { name: "Show" }).click();
    await expect(page.locator("[data-slot=image][data-status=loading]")).toHaveCount(2);
    await expect(page.locator("[data-slot=image][data-status=error]")).toHaveCount(2);
    await expectReadable(page);
  });

  test("with far more words than the shape has room for", { tag: "@engines" }, async ({ page }) => {
    await open(page, "Long");
    // The height they need depends on the font.
    await page.addStyleTag({ content: "body{font-family:Arial,sans-serif}" });
    await loaded(page, 3);
    await expectReadable(page);
    for (const cover of ["gradient", "blur"]) {
      const [root, picture, content] = [
        await box(page, cover),
        await box(page, cover, "image-cover-picture"),
        await box(page, cover, "image-cover-content"),
      ];
      expect(root.width).toBeCloseTo(240, 0);
      // It has grown with them, the picture too, and nothing is cut.
      expect(root.height).toBeGreaterThan(300);
      expect(picture.height).toBeCloseTo(root.height, 0);
      expect(content.y).toBeGreaterThanOrEqual(root.y - 0.5);
      expect(content.bottom).toBeLessThanOrEqual(root.bottom + 0.5);
      const wider = await page
        .getByTestId(cover)
        .evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(wider).toBe(0);
    }
    expect((await box(page, "short")).height).toBeCloseTo(135, 0);
  });
});

test("fills a row in which one cover is higher than the others", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Rows");
  await loaded(page, 6);
  for (const row of ["grid", "flex"]) {
    const high = await box(page, `${row}-two`);
    expect(high.height).toBeGreaterThan(200);
    for (const id of ["one", "three"]) {
      const [cover, picture, content] = [
        await box(page, `${row}-${id}`),
        await box(page, `${row}-${id}`, "image-picture"),
        await box(page, `${row}-${id}`, "image-cover-content"),
      ];
      expect(cover.width).toBeCloseTo(high.width, 0);
      expect(cover.height).toBeCloseTo(high.height, 0);
      expect(picture.height).toBeCloseTo(cover.height, 0);
      expect(picture.width).toBeCloseTo(cover.width, 0);
      expect(content.bottom).toBeCloseTo(cover.bottom, 0);
    }
  }
});

test("stands a panel under the picture in a column, and on it where there is room", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await open(page, "Panels");
  const [picture, below] = [
    await box(page, "narrow", "image-cover-picture"),
    await box(page, "narrow", "image-cover-content"),
  ];
  expect(picture.height).toBeCloseTo(150, 0);
  expect(below.y).toBeCloseTo(picture.bottom, 0);
  expect(below.width).toBeCloseTo(300, 0);
  expect((await box(page, "narrow")).bottom).toBeCloseTo(below.bottom, 0);

  const [cover, on] = [await box(page, "wide"), await box(page, "wide", "image-cover-content")];
  expect(cover.height).toBeCloseTo(400, 0);
  expect(on.x).toBeCloseTo(cover.x + 16, 0);
  expect(on.bottom).toBeCloseTo(cover.bottom - 16, 0);
  expect(on.width).toBeCloseTo(448, 0);
  await expectReadable(page);
});

test("opens its link wherever it is pressed, but for a button of its own", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Linked");
  await expect(page.getByRole("link", { name: "The studio", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toHaveText("1");
  expect(new URL(page.url()).hash).toBe("");
  const cover = await box(page, "cover");
  await page.mouse.click(cover.x + 12, cover.y + 12);
  await expect(page).toHaveURL(/#studio$/);
});

test("draws the ring of its link round all of it", async ({ page }) => {
  await open(page, "Linked");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "The studio" })).toBeFocused();
  const { style, width, offset } = await page.getByTestId("cover").evaluate((element) => {
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element);
    return { style: outlineStyle, width: outlineWidth, offset: outlineOffset };
  });
  expect(style).not.toBe("none");
  expect(width).toBe("3px");
  expect(offset).toBe("2px");
});

test("brings the picture closer under the pointer, and leaves it still with reduced motion", async ({
  page,
}) => {
  await open(page, "Linked");
  const width = async () => (await box(page, "cover", "image")).width;
  expect(await width()).toBeCloseTo(360, 0);
  await page.getByTestId("cover").hover({ position: { x: 100, y: 60 } });
  await expect.poll(width).toBeCloseTo(360 * 1.04, 0);
  // Cut by the cover, which itself stays as it was.
  expect((await box(page, "cover")).width).toBeCloseTo(360, 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(width).toBeCloseTo(360, 0);
});

test("keeps to a height of the app's own, and its words with it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Heights");
  for (const [id, height] of [
    ["fixed", 200],
    ["most", 240],
    ["least", 360],
  ] as const) {
    const [cover, picture, content] = [
      await box(page, id),
      await box(page, id, "image-picture"),
      await box(page, id, "image-cover-content"),
    ];
    expect(cover.height, id).toBeCloseTo(height, 0);
    expect(picture.height, id).toBeCloseTo(height, 0);
    expect(content.bottom, id).toBeCloseTo(cover.bottom, 0);
  }
});

test("is as high as the window, or higher", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await open(page, "Screen");
  expect((await box(page, "cover")).height).toBeCloseTo(600, 0);
  expect((await box(page, "cover", "image-picture")).height).toBeCloseTo(600, 0);
  await page.setViewportSize({ width: 320, height: 120 });
  // The window is lower than the words now, and they are not cut.
  await expect
    .poll(async () => (await box(page, "cover")).height)
    .toBeCloseTo((await box(page, "cover", "image-cover-scrim")).height, 0);
});

for (const width of [320, 1280])
  test(`stays where the server's page has it, ${width}px wide`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const places = async () => {
      const found: Record<string, number[]> = {};
      for (const id of ["head", "panel", "card", "after"]) {
        const { x, y, width, height } = await box(page, id);
        found[id] = [x, y, width, height].map(Math.round);
      }
      return found;
    };
    await open(page, "Whole", { hydrate: "never" });
    const before = await places();
    expect(before.head?.[2]).toBe(width);
    await open(page, "Whole");
    expect(await places()).toEqual(before);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(width);
  });
