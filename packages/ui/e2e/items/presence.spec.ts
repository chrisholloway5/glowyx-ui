import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("presence");

test("the mark follows the avatar's size, and is never under 10px", async ({ page }) => {
  await open(page, "Sizes");
  const widths = await page
    .locator("[data-slot=presence-dot]")
    .evaluateAll((dots) => dots.map((dot) => dot.getBoundingClientRect().width));
  expect(widths).toEqual([10, 10, 12, 14, 18, 24]);
});

test("in a group the next avatar doesn't cover the mark", async ({ page }) => {
  await open(page, "Group");
  const first = page.locator("[data-slot=presence]").first();
  const mark = await first.locator("[data-slot=presence-dot]").boundingBox();
  const next = await page.locator("[data-slot=avatar]").nth(1).boundingBox();
  if (!mark || !next) throw new Error("no mark or no avatar");
  // They do lie on each other.
  expect(mark.x + mark.width).toBeGreaterThan(next.x);
  const picture = await page.screenshot({
    clip: { x: mark.x + mark.width - 4, y: mark.y + mark.height / 2, width: 1, height: 1 },
  });
  const [red = 255, green = 0] = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = document.createElement("canvas").getContext("2d");
    context?.drawImage(image, 0, 0);
    return [...(context?.getImageData(0, 0, 1, 1).data ?? [])];
  }, picture.toString("base64"));
  expect(green).toBeGreaterThan(red);
});

test("three waves go out when somebody comes, and then it rests", async ({ page }) => {
  await open(page, "Arrives");
  const waves = page.locator("[data-slot=presence-waves]");
  await expect(waves).toHaveCount(0);
  await page.getByRole("button", { name: "Change" }).click();
  const timing = await waves.evaluate((el) => {
    const [animation] = el.getAnimations();
    const { iterations, endTime } = animation?.effect?.getComputedTiming() ?? {};
    animation?.finish();
    return { iterations, endTime: Number(endTime) };
  });
  expect(timing.iterations).toBe(3);
  expect(timing.endTime).toBeLessThan(5000);
  await expect(waves).toHaveCSS("opacity", "0");
});
