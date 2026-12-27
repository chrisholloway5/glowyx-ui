import { expect, type Locator, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "shop-campaign", show: "block" };

test.use({ contextOptions: { reducedMotion: "reduce" } });

const region = (page: Page) => page.getByRole("region", { name: /^Three glazes/ });
const boxOf = async (locator: Locator) => {
  await expect(locator).toBeVisible();
  // The drawing of the picture comes later and takes the place of its stand-in, maybe just now.
  const found: { x: number; y: number; width: number; height: number }[] = [];
  await expect(async () => {
    const box = await locator.boundingBox();
    if (!box) throw new Error("It isn't there.");
    found.push(box);
  }).toPass();
  const [box] = found;
  if (!box) throw new Error("It isn't there.");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};

for (const look of ["beside", "over"] as const)
  test(`on a phone the words stand below the picture and never on it, ${look}`, async ({
    page,
  }) => {
    for (const width of [320, 390, 700]) {
      await page.setViewportSize({ width, height: 900 });
      await openPiece(page, show, { props: { look } });
      const picture = await boxOf(region(page).locator("[data-slot=shop-picture]").first());
      const title = await boxOf(region(page).getByRole("heading", { level: 2 }));
      const kicker = await boxOf(region(page).getByText("New this winter"));
      expect(kicker.y).toBeGreaterThanOrEqual(picture.bottom);
      expect(title.y).toBeGreaterThan(kicker.y);
      expect(title.right).toBeLessThanOrEqual(width);
    }
  });

for (const dir of ["ltr", "rtl"] as const)
  test(`words over a picture stand on a plain ground, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    for (const width of [900, 1280, 1600]) {
      await page.setViewportSize({ width, height: 900 });
      await openPiece(page, show, { ...(dir === "rtl" && { dir }), props: { look: "over" } });
      const fade = region(page).locator("[aria-hidden=true][class*=gradient]");
      await expect(fade).toBeVisible();
      const ground = await boxOf(fade);
      // Up to 48% of the width nothing of the picture shows through.
      for (const words of await region(page).locator("h2, p, a").all()) {
        const { x, right } = await boxOf(words);
        const share = dir === "ltr" ? right - ground.x : ground.right - x;
        expect(share / ground.width).toBeLessThanOrEqual(0.48);
      }
    }
  });

test("the picture is as high as the words beside it, and the goods are reached by Tab", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const link = region(page).getByRole("link", { name: "See the winter glazes" });
  const picture = await boxOf(region(page).locator("[data-slot=shop-picture]").first());
  const words = await boxOf(link.locator(".."));
  expect(Math.abs(picture.height - words.height)).toBeLessThanOrEqual(1);
  // Safari's Tab passes by links unless it is told otherwise.
  if (browserName === "webkit") return;
  await link.focus();
  for (const name of ["Everyday bowl", "Stoneware mug", "Serving bowl"]) {
    await page.keyboard.press("Tab");
    await expect(region(page).getByRole("link", { name })).toBeFocused();
  }
});
