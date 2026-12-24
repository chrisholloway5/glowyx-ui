import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/text.fixture");
const everywhere = { tag: "@engines" };

test("a number behind a Hebrew name stays behind it", everywhere, async ({ page }) => {
  await open(page);
  const name = await page.getByTestId("name").boundingBox();
  const count = await page.getByTestId("count").boundingBox();
  expect(count?.x).toBeGreaterThan((name?.x ?? 0) + (name?.width ?? 0) - 1);
});

test("short lines in the middle stand in the middle of the box", everywhere, async ({ page }) => {
  await open(page);
  const { left, right, width } = await page.getByTestId("middle").evaluate((text) => {
    const box = text.getBoundingClientRect();
    const around = (text.parentElement as HTMLElement).getBoundingClientRect();
    return { left: box.left - around.left, right: around.right - box.right, width: box.width };
  });
  expect(width).toBeLessThan(260);
  expect(left).toBeCloseTo(right, 0);
});

test("without props it looks like the text around it", async ({ page }) => {
  await open(page);
  const look = await page.getByTestId("plain").evaluate((text) => {
    const of = (element: Element) => {
      const { fontSize, fontWeight, fontStyle, lineHeight, letterSpacing, color, margin } =
        getComputedStyle(element);
      return { fontSize, fontWeight, fontStyle, lineHeight, letterSpacing, color, margin };
    };
    return [of(text), of(text.parentElement as HTMLElement)];
  });
  expect(look[0]).toEqual(look[1]);
});
