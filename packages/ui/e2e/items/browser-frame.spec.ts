import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/browser-frame.fixture");

const boxOf = async (page: Page, id: string, slot = "") => {
  const at = page.getByTestId(id);
  const box = await (slot ? at.locator(`[data-slot=browser-frame-${slot}]`) : at).boundingBox();
  if (!box) throw new Error(`${slot || "the box"} of ${id} has no box`);
  return box;
};

test("the server's page is drawn at the size it keeps", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const view = await boxOf(page, "shaped", "view");
  // A hairline on each side.
  expect(view.width).toBe(638);
  expect(view.height).toBeCloseTo(319, 0);
  const before = await boxOf(page, "shaped-page");
  expect(before.width).toBeCloseTo(638, 0);
  expect(before.height).toBeCloseTo(319, 0);
  await page.evaluate(() => (window as unknown as { takeOver: () => void }).takeOver());
  await page.waitForTimeout(100);
  expect(await boxOf(page, "shaped-page")).toEqual(before);
});

test("without a ratio the window is as tall as its page is drawn", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const drawn = await boxOf(page, "tall-page");
  expect(drawn.height).toBeCloseTo((1000 * 318) / 1280, 0);
  expect((await boxOf(page, "tall", "view")).height).toBeCloseTo(drawn.height, 0);
});

test("a long address keeps its host, and its page while there is room", async ({ page }) => {
  await open(page);
  const cut = (id: string, slot: string) =>
    page
      .getByTestId(id)
      .locator(`[data-slot=browser-frame-${slot}]`)
      .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(await cut("narrow", "host")).toBe(0);
  expect(await cut("narrow", "path")).toBeGreaterThan(0);
  // Where not even the host fits, its end is what stays.
  const pill = await boxOf(page, "tiny", "address");
  const host = await boxOf(page, "tiny", "host-text");
  expect(host.x).toBeLessThan(pill.x);
  expect(host.x + host.width).toBeLessThanOrEqual(pill.x + pill.width);
  for (const id of ["narrow", "tiny"]) {
    const [bar, end] = [await boxOf(page, id, "bar"), await boxOf(page, id, "controls")];
    expect(end.x).toBeGreaterThanOrEqual(bar.x);
    expect(end.width).toBeGreaterThan(20);
  }
});

test("tabs without room are left out whole", async ({ page }) => {
  await open(page);
  const row = await boxOf(page, "narrow-tabs", "tabs");
  const drawn = await page
    .getByTestId("narrow-tabs")
    .locator("[data-slot=browser-frame-tab]")
    .evaluateAll((all) => all.map((tab) => tab.getBoundingClientRect().toJSON()));
  const seen = drawn.filter((tab) => tab.top < row.y + row.height - 1);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.length).toBeLessThan(drawn.length);
  for (const tab of seen) expect(tab.right).toBeLessThanOrEqual(row.x + row.width + 1);
});

test("the dots stand at the height of the tabs", async ({ page }) => {
  await open(page);
  const middle = async (slot: string) => {
    const box = await page
      .getByTestId("narrow-tabs")
      .locator(`[data-slot=browser-frame-${slot}]`)
      .first()
      .boundingBox();
    return (box?.y ?? 0) + (box?.height ?? 0) / 2;
  };
  expect(Math.abs((await middle("dot")) - (await middle("tab-title")))).toBeLessThan(1.5);
});

test("Tab finds what scrolls and what is live, and the bar stays", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const scroller = page.getByRole("group", { name: "A long page" });
  await expect(scroller).toHaveAttribute("tabindex", "0");
  expect((await boxOf(page, "long", "view")).height).toBeCloseTo(200, 0);
  expect((await scroller.boundingBox())?.height).toBeCloseTo(200, 0);
  await page.keyboard.press("Tab");
  await expect(scroller).toBeFocused();
  const bar = await boxOf(page, "long", "bar");
  await page.keyboard.press("End");
  await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(2000);
  expect(await boxOf(page, "long", "bar")).toEqual(bar);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Press me" })).toBeFocused();
});

test("a page in a frame has the width it is asked for", async ({ page }) => {
  await open(page);
  const frame = page.getByTestId("framed").locator("iframe");
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText("Wide")).toHaveCSS("color", "rgb(0, 0, 200)");
  expect((await boxOf(page, "framed", "view")).width).toBe(198);
});
