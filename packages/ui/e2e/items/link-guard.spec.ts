import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("link-guard");

const dialog = (page: Page) => page.getByRole("alertdialog");
const report = (page: Page) => page.getByRole("link", { name: "The report" });

test.beforeEach(async ({ context }) => {
  await context.route("https://news.example/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>News</title>" }),
  );
});

test("Ctrl and the middle button open nothing before the question", { tag: "@engines" }, async ({
  page,
  context,
}) => {
  await open(page, "Answer");
  for (const press of [
    { modifiers: ["ControlOrMeta"] },
    { modifiers: ["Shift"] },
    { button: "middle" },
  ] as const) {
    await report(page).click(press as Parameters<ReturnType<typeof report>["click"]>[0]);
    await expect(dialog(page)).toBeVisible();
    expect(context.pages()).toHaveLength(1);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
  }
});

test("the new tab has no way back and doesn't hear where people came from", async ({ page }) => {
  await open(page, "Answer");
  await report(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  const opened = page.context().waitForEvent("page");
  await dialog(page).getByRole("link", { name: "Open" }).click();
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe("https://news.example/a");
  expect(await tab.evaluate(() => [window.opener, document.referrer])).toEqual([null, ""]);
  await expect(dialog(page)).toHaveCount(0);
  await expect(report(page)).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 480 } });

  test("a long address scrolls in its box, by keyboard too", async ({ page }) => {
    await open(page, "Answer");
    await page.getByRole("link", { name: "The long one" }).click();
    const address = page.getByRole("group", { name: "Address" });
    await expect(address).toBeVisible();
    const box = await address.boundingBox();
    expect(box?.height).toBeLessThanOrEqual(144);
    expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
    await expect(page.getByRole("button", { name: "Cancel" })).toBeInViewport();
    await address.focus();
    await page.keyboard.press("End");
    await expect
      .poll(() => address.evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 1))
      .toBe(true);
  });
});
