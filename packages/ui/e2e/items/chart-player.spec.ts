import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-player.fixture");
const group = (page: Page, name: string) => page.getByRole("group", { name });
const date = (player: Locator) => player.locator('[data-slot="chart-player-date"]');

async function box(part: Locator) {
  const found = await part.boundingBox();
  if (!found) throw new Error("A part has no box");
  return found;
}

test("has the date at the end of the row, and above it in a narrow place", async ({ page }) => {
  await open(page);
  for (const [name, above] of [
    ["Wide", false],
    ["Narrow", true],
  ] as const) {
    const player = group(page, name);
    const text = await box(date(player));
    const button = await box(player.getByRole("button"));
    expect(text.y + text.height <= button.y, name).toBe(above);
    expect(text.x > button.x + button.width, name).toBe(!above);
  }
});

test("keeps the slider in its place under dates of any length", async ({ page }) => {
  await open(page);
  const player = group(page, "Wide");
  const track = player.locator('[data-slot="chart-player-track"]');
  const before = await box(track);
  await player.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await expect(date(player)).toHaveText("31 December");
  expect(await box(track)).toEqual(before);
});

test("plays to the end, and rests while it is out of view", async ({ page }) => {
  await open(page);
  const player = group(page, "Wide");
  await player.getByRole("button", { name: "Play" }).click();
  await expect(player.getByRole("button", { name: "Restart" })).toBeVisible();
  await expect(date(player)).toHaveText("1 June");

  const far = group(page, "Far");
  // Pressed from code, which doesn't scroll to it.
  await far.getByRole("button").evaluate((button: HTMLElement) => button.click());
  await page.waitForTimeout(700);
  await expect(date(far)).toHaveText("1 May");
  await far.scrollIntoViewIfNeeded();
  await expect(date(far)).toHaveText("1 June");
});
