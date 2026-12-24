import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/dot-map.fixture");

test("knows the place under the pointer, and picks it", async ({ page }) => {
  await open(page);
  const map = page.getByTestId("map");
  const plot = map.locator("[data-slot=dot-map-plot]");
  const box = (await plot.boundingBox()) as { x: number; y: number };
  const at = async (id: string) => {
    const point = await map.locator(`[data-slot=dot-map-point][data-id=${id}]`).boundingBox();
    return {
      x: (point?.x ?? 0) + (point?.width ?? 0) / 2 - box.x,
      y: (point?.y ?? 0) + (point?.height ?? 0) / 2 - box.y,
    };
  };
  const [london, paris] = [await at("lon"), await at("par")];
  expect(Math.hypot(london.x - paris.x, london.y - paris.y)).toBeGreaterThan(10);

  const tooltip = page.locator("[data-slot=chart-tooltip]");
  await plot.hover({ position: london });
  await expect(tooltip).toContainText("London");
  await plot.hover({ position: paris });
  await expect(tooltip).toContainText("Paris");
  await plot.click({ position: paris });
  await expect(page.getByRole("button", { name: "Deselect Paris" })).toBeVisible();

  // Three rings, and then it rests.
  const pulse = map.locator("[data-slot=dot-map-pulse]");
  const lasts = await pulse.evaluate((ring) => {
    const { duration, iterations } = ring.getAnimations()[0]?.effect?.getTiming() ?? {};
    return Number(duration) * (iterations ?? 0);
  });
  expect(lasts).toBeGreaterThan(0);
  expect(lasts).toBeLessThanOrEqual(5000);
});

test("lets the pointer through a decorative map", async ({ page }) => {
  await open(page);
  const picture = page.getByTestId("picture");
  await expect(picture).toHaveCSS("pointer-events", "none");
  const map = await page.getByTestId("map").boundingBox();
  const box = await picture.boundingBox();
  expect(box?.width).toBe(map?.width);
  expect(box?.height).toBeGreaterThan(200);
});
