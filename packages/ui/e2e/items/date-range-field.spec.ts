import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-range-field.fixture");

const date = (page: Page, id: string, side: "start" | "end") =>
  page.getByTestId(id).locator(`[data-side=${side}]`);

test("typed from the label to Enter, both dates are sent", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByText("Stay", { exact: true }).click();
  await page.keyboard.type("2412202628122026");
  await expect(date(page, "stay", "end").locator("[data-type=year] input")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("2026-12-24 2026-12-28");
});

test("a form without the end leads to it and says so", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByText("Stay", { exact: true }).click();
  await page.keyboard.type("24122026");
  // With the keyboard: the Field's message moves the button down once the focus leaves, and a slow click misses it.
  await page.getByRole("button", { name: "Save" }).press("Enter");
  await expect(date(page, "stay", "end").locator("[data-type=day] input")).toBeFocused();
  // The browser's own message is the first to say so. The Field's comes once the focus leaves.
  await page.getByRole("button", { name: "Save" }).focus();
  await expect(page.getByText("Enter the end date too.")).toBeVisible();
  await expect(page.locator("output")).toHaveText("");
});

test("in a narrow box the end stands below the start, inside the frame", async ({ page }) => {
  await open(page);
  const start = date(page, "stay", "start");
  const end = date(page, "stay", "end");
  const y = async (at: typeof start) => (await at.boundingBox())?.y ?? Number.NaN;
  expect(await y(start)).toBe(await y(end));
  await page.getByTestId("stay").evaluate((box) => {
    box.style.width = "190px";
  });
  await expect.poll(async () => (await y(end)) - (await y(start))).toBeGreaterThan(20);
  const frame = await page
    .getByTestId("stay")
    .locator("[data-slot=date-range-field]")
    .boundingBox();
  const last = await end.boundingBox();
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(
    (frame?.y ?? 0) + (frame?.height ?? 0),
  );
});

test("on a right-to-left page the start is on the right, and Arrow Left goes on", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const start = date(page, "arabic", "start");
  const end = date(page, "arabic", "end");
  const x = async (at: typeof start) => (await at.boundingBox())?.x ?? Number.NaN;
  expect(await x(start)).toBeGreaterThan(await x(end));
  await start.locator("input").last().focus();
  await page.keyboard.press("ArrowLeft");
  await expect(end.locator("input").first()).toBeFocused();
});
