import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./approval-chain.fixture.js";

const open = fixture("../items/approval-chain.fixture");

const places = (box: Element) =>
  [...box.querySelectorAll("[data-step]")].map((step) => {
    const { x, y } = step.getBoundingClientRect();
    return { x: Math.round(x), y: Math.round(y) };
  });

test("stands side by side where there is room, and under each other where not", async ({
  page,
}) => {
  await open(page);
  const wide = await page.getByTestId("wide").evaluate(places);
  expect(new Set(wide.map((step) => step.y)).size).toBe(1);
  expect(wide[0]?.x).toBeLessThan(wide[2]?.x ?? 0);
  const narrow = page.getByTestId("narrow");
  const under = await narrow.evaluate(places);
  expect(new Set(under.map((step) => step.x)).size).toBe(1);
  expect(await narrow.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0);
});

test("runs from the right in right-to-left text", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const wide = await page.getByTestId("wide").evaluate(places);
  expect(wide[0]?.x).toBeGreaterThan(wide[2]?.x ?? 0);
});
