import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/generated-image.fixture");

test("keeps its place from waiting to finished, with a picture in every frame", async ({
  page,
}) => {
  await render(page);
  const tile = page.getByTestId("one").locator("[data-slot=generated-image]");
  const next = page.getByRole("button", { name: "Next" });
  const place = async () => ({
    tile: await tile.boundingBox(),
    below: await page.getByTestId("below").boundingBox(),
  });
  const before = await place();
  expect(before.tile?.width).toBe(320);
  expect(before.tile?.height).toBeCloseTo(320 / 1.5, 1);

  await next.click();
  await expect(tile.locator("img")).toHaveCount(1);
  expect(await place()).toEqual(before);
  // From here on somebody looks at each frame.
  await tile.evaluate((element) => {
    const seen = { empty: 0, frames: 0 };
    Object.assign(window, { seen });
    const look = () => {
      seen.frames += 1;
      const drawn = [...element.querySelectorAll("img")].some(
        (image) => image.complete && image.naturalWidth > 0,
      );
      if (!drawn) seen.empty += 1;
      requestAnimationFrame(look);
    };
    look();
  });
  await next.click();
  await expect(tile.getByRole("img", { name: "One colour" })).toHaveAttribute("src", /blue/);
  await next.click();
  await expect(tile.getByRole("group").getByRole("button")).toHaveCount(2);
  await expect(tile.getByRole("img", { name: "One colour" })).toHaveAttribute("src", /red/);
  const seen = await page.evaluate(() => (window as unknown as { seen: object }).seen);
  expect(seen).toMatchObject({ empty: 0 });
  expect(await place()).toEqual(before);

  await tile.getByRole("button", { name: "Make another" }).press("Enter");
  await expect(tile).toBeFocused();
  await expect(tile.locator("img")).toHaveCount(0);
});

test("a press on a picture chooses it, and one on its button saves it", async ({ page }) => {
  await render(page);
  const group = page.getByRole("radiogroup", { name: "Versions" });
  const green = group.getByRole("radio", { name: "Green" });
  const download = page.waitForEvent("download");
  await group.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("green.svg");
  await expect(green).not.toBeChecked();
  await green.click({ position: { x: 40, y: 80 } });
  await expect(green).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(group.getByRole("radio", { name: "Red" })).toBeChecked();
  // The two that are still to come keep a place of the same size.
  const boxes = await group
    .locator("[data-slot=generated-image]")
    .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().height)));
  expect(boxes).toHaveLength(4);
  expect(new Set(boxes).size).toBe(1);
});
