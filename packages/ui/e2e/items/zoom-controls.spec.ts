import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { placesOnScreen } from "./engines.js";

const open = fixture("../items/zoom-controls.fixture");
const button = (page: Page, name: string) => page.getByRole("button", { name });
const view = async (page: Page) =>
  JSON.parse((await page.getByRole("status").textContent()) ?? "") as {
    x: number;
    y: number;
    zoom: number;
  };

test("a plain wheel scrolls the page and says which key zooms", async ({ page }) => {
  await placesOnScreen(page);
  await open(page);
  const box = await page.getByTestId("around").boundingBox();
  if (!box) throw new Error("The drawing has no box");
  await page.mouse.move(box.x + 50, box.y + 50);
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.wheel(0, 40);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(page.getByText(/^Hold .+ and scroll to zoom$/)).toBeVisible();
  expect((await view(page)).zoom).toBe(1);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await view(page)).zoom).toBeGreaterThan(1);
  await expect(page.getByText(/^Hold .+ and scroll to zoom$/)).toBeHidden();
});

test("the buttons do all that gestures do, by keyboard alone", async ({ page }) => {
  await open(page);
  const zoomIn = button(page, "Zoom in");
  await zoomIn.focus();
  for (let press = 0; press < 5; press++) await page.keyboard.press("Enter");
  await expect.poll(async () => (await view(page)).zoom).toBe(3);
  // At its end it is off, and still where the focus is.
  await expect(zoomIn).toHaveAttribute("aria-disabled", "true");
  await expect(zoomIn).toBeFocused();

  for (let press = 0; press < 4; press++) await button(page, "Move left").press("Enter");
  await expect.poll(async () => (await view(page)).x).toBeCloseTo(1 / 6, 3);
  await expect(button(page, "Move left")).toBeFocused();
  await expect(button(page, "Move left")).toHaveAttribute("aria-disabled", "true");
  await button(page, "Show everything").press("Enter");
  await expect.poll(() => view(page)).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
  await expect(button(page, "Show everything")).toBeFocused();
  await expect(button(page, "Move left")).toHaveCount(0);
});

test("two quick presses on a button are none on the drawing", async ({ page }) => {
  await open(page);
  await button(page, "Zoom in").dblclick();
  await expect.poll(async () => (await view(page)).zoom).toBeCloseTo(2.25, 5);
});
