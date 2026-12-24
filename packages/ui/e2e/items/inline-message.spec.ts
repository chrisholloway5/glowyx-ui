import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/inline-message.fixture");

/** The first line of a message's text. */
const firstLine = (message: Locator) =>
  message.evaluate((el) => {
    const text = el.querySelector("[data-slot=inline-message-text]") ?? el;
    const range = document.createRange();
    range.selectNodeContents(text.lastChild ?? text);
    const { x, y, bottom } = range.getClientRects()[0] as DOMRect;
    return { x, y, bottom };
  });

test("the text doesn't move when the tone changes", async ({ page }) => {
  await open(page);
  const message = page.getByTestId("changing");
  const before = await firstLine(message);
  for (const tone of ["success", "warning", "error", "info"]) {
    await page.getByRole("button", { name: "Next tone" }).click();
    await expect(message).toHaveAttribute("data-tone", tone);
    expect(await firstLine(message), tone).toEqual(before);
  }
});

test("with live and no text it is there for a screen reader and takes no room", async ({
  page,
}) => {
  await open(page);
  const row = page.getByTestId("row");
  const button = await row.getByRole("button").boundingBox();
  // Not even the gap of the row.
  expect((await row.boundingBox())?.width).toBe(button?.width);
  expect((await page.getByTestId("column").boundingBox())?.height).toBe(0);
  const region = row.getByRole("status");
  await expect(region).toHaveCount(1);
  await region.evaluate((el) => {
    el.setAttribute("data-same", "");
  });

  await row.getByRole("button").click();
  await expect(region).toHaveText("Saved");
  await expect(region).toHaveAttribute("data-same");
  expect((await region.boundingBox())?.x).toBeCloseTo((button?.x ?? 0) + (button?.width ?? 0) + 20);
});

test("wraps in a narrow cell, with its icon whole on the first line", async ({ page }) => {
  await open(page);
  const message = page.getByTestId("narrow");
  const box = await message.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(160);
  expect(box?.height).toBeGreaterThan(60);
  expect(await message.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const icon = await message.locator("[data-slot=inline-message-chip]").boundingBox();
  expect(icon).toMatchObject({ width: 16, height: 16 });
  expect((icon?.y ?? 0) - (box?.y ?? 0)).toBeCloseTo(2);
});

test("shares the baseline of the text beside it", async ({ page }) => {
  await open(page);
  const baseline = (locator: Locator) =>
    locator.evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.cssText = "display:inline-block;width:0;height:0";
      el.append(probe);
      const { bottom } = probe.getBoundingClientRect();
      probe.remove();
      return bottom;
    });
  const text = page.getByTestId("in-line").locator("[data-slot=inline-message-text]");
  expect(await baseline(text)).toBeCloseTo(await baseline(page.getByTestId("before")), 0);
});
