import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/timer.fixture");

test("the button keeps its width and its place while its word changes", async ({ page }) => {
  await open(page);
  const timer = page.getByRole("group", { name: "Tenths" });
  const button = timer.locator("[data-slot=timer-start]");
  const before = await button.boundingBox();
  await timer.getByRole("button", { name: "Start" }).click();
  await expect(timer.locator("[data-slot=timer-time]")).toHaveText(/^0:00\.[3-9]$/);
  expect(await button.boundingBox()).toEqual(before);
  await timer.getByRole("button", { name: "Pause" }).click();
  await expect(timer.getByRole("button", { name: "Continue" })).toBeFocused();
  expect(await button.boundingBox()).toEqual(before);
  await timer.getByRole("button", { name: "Reset" }).click();
  await expect(timer.getByRole("button", { name: "Reset" })).toBeFocused();
  await expect(timer.locator("[data-slot=timer-time]")).toHaveText("0:00.0");
});

test("a hundred hours stay inside a small ring", async ({ page }) => {
  await open(page);
  const timer = page.getByRole("group", { name: "Long" });
  const ring = await timer.locator("[data-slot=timer-ring]").boundingBox();
  const time = await timer.locator("[data-slot=timer-clock]").boundingBox();
  await expect(timer.locator("[data-slot=timer-clock]")).toHaveText("100:00:00");
  expect(time?.width).toBeLessThan((ring?.width ?? 0) * 0.86);
});

test("the ring empties to nothing at the end", async ({ page }) => {
  await open(page);
  const timer = page.getByRole("group", { name: "Ring" });
  await timer.getByRole("button", { name: "Start" }).click();
  await expect(timer).toHaveAttribute("data-status", "finished", { timeout: 8000 });
  await expect(timer.locator("[data-slot=timer-ring-rest]")).toHaveCSS("opacity", "0");
  await expect(timer.locator("[data-slot=timer-announcement]")).toHaveText("Time is up");
});
