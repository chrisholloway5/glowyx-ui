import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/tile-map.fixture");

test("has tiles that a finger finds on a phone, and picks one", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  const tile = page.locator("[data-slot=tile-map-tile][data-id=CA]");
  const plot = page.locator("[data-slot=tile-map-plot]");
  const [box, all] = [await tile.boundingBox(), await plot.boundingBox()];
  expect(box?.width).toBeGreaterThanOrEqual(24);
  expect(box?.height).toBeGreaterThanOrEqual(24);
  const position = {
    x: (box?.x ?? 0) + (box?.width ?? 0) / 2 - (all?.x ?? 0),
    y: (box?.y ?? 0) + (box?.height ?? 0) / 2 - (all?.y ?? 0),
  };
  await plot.hover({ position });
  await expect(page.locator("[data-slot=chart-tooltip]")).toContainText("California");
  await plot.click({ position });
  await expect(page.getByRole("button", { name: "Deselect California" })).toBeVisible();
  await expect(page.locator("[data-slot=tile-map-picked]")).toBeVisible();
});

test("goes to the tile that lies in an arrow's way", async ({ page }) => {
  await open(page);
  const slider = page.getByRole("slider", { name: "Members" });
  await slider.focus();
  await expect(slider).toHaveAttribute("aria-valuetext", /^Alabama/);
  // Its neighbour on the map, which by name comes much later.
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", /^North Carolina/);
});
