import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "dashboard-start", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const rows = (page: Page) =>
  page.getByRole("list", { name: "Waiting for you" }).locator(":scope > li");
const parts = ["waiting", "day", "recent", "places", "figures"];
const all = (state: string) => Object.fromEntries(parts.map((part) => [part, state]));

test("a done row stays where it is, and the next one gets the focus", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await openPiece(page, show);
  const third = rows(page).nth(2);
  const before = await third.boundingBox();
  await button(page, "Approve the offer for the harp").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Undo: Offer for the harp")).toBeVisible();
  await expect(third).toBeFocused();
  expect(await third.boundingBox()).toEqual(before);
  await button(page, "Undo: Offer for the harp").click();
  await expect(button(page, "Approve the offer for the harp")).toBeVisible();
  expect(await third.boundingBox()).toEqual(before);
});

test("a part that comes late moves nothing below it by more than a line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  const topOf = async (props: Record<string, unknown>) => {
    await openPiece(page, show, { props });
    await page.waitForTimeout(400);
    const box = await page.getByRole("heading", { name: "Shortcuts" }).boundingBox();
    return box?.y ?? 0;
  };
  const top = await topOf({});
  for (const state of ["loading", "error"])
    expect(Math.abs((await topOf({ status: { recent: state } })) - top)).toBeLessThanOrEqual(2);
  expect(Math.abs((await topOf({ status: { day: "loading" } })) - top)).toBeLessThanOrEqual(2);
  expect(Math.abs((await topOf({ status: all("loading") })) - top)).toBeLessThanOrEqual(24);
  // A phone has the step of a row below its text, and texts of two lines or three.
  await page.setViewportSize({ width: 390, height: 844 });
  const topOnPhone = await topOf({});
  expect(Math.abs((await topOf({ status: { waiting: "loading" } })) - topOnPhone)).toBeLessThan(60);
});

test("on a phone targets are high enough, and only the recent things scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  const targets = [
    button(page, "New"),
    button(page, "Approve the offer for the harp"),
    page.getByRole("link", { name: "Open repairs" }),
    page.getByRole("link", { name: /^Repair Viola/ }),
  ];
  for (const target of targets)
    expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(43.9);
  await button(page, "Change").click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("places are pinned and moved with the keyboard, and the focus stays on the button", async ({
  page,
}) => {
  await openPiece(page, show);
  await button(page, "Change").click();
  const up = button(page, "Move Strings and parts up");
  await up.focus();
  await page.keyboard.press("Enter");
  // It is at the top now, and a button that went dead would drop the focus.
  await expect(up).toBeFocused();
  await expect(up).toHaveAttribute("aria-disabled", "true");
  await button(page, "Finish").click();
  const links = page.getByRole("link", { name: /^(Open repairs|Strings and parts)$/ });
  await expect(links.first()).toHaveText("Strings and parts");
});

test("what can be begun stands in the menu of one button", async ({ page }) => {
  await openPiece(page, show);
  await button(page, "New").click();
  await expect(page.getByRole("menuitem", { name: "New offer" })).toHaveAttribute(
    "href",
    "#new-offer",
  );
});
