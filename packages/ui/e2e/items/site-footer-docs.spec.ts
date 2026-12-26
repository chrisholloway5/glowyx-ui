import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "site-footer-docs", show: "block" };
const eighty = "What happens when two people change the same word in a document at the same time";

test("an only next link stays at the end side", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  for (const dir of [undefined, "rtl"] as const) {
    await openPiece(page, show, { props: { previous: null }, dir });
    const box = await page.getByRole("link", { name: /^Next/ }).boundingBox();
    const middle = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    expect(dir ? 640 - middle : middle - 640).toBeGreaterThan(200);
  }
});

test("titles of eighty letters wrap, and nothing is wider than a phone", async ({ page }) => {
  const props = {
    previous: { title: eighty, href: "/a" },
    next: { title: eighty, href: "/b" },
  };
  await openPiece(page, show, { props });
  for (const width of [320, 390, 600, 768, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide, `${width}`).toBe(0);
    for (const title of await page.getByText(eighty).all()) {
      const cut = await title.evaluate((one) => one.scrollHeight - one.clientHeight);
      expect(cut, `${width}`).toBeLessThanOrEqual(1);
    }
  }
});

test("remembers the answer, says it on the next visit, and moves nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show, { props: { path: "/docs/remembered" } });
  const footer = page.locator("footer");
  const height = async () => (await footer.boundingBox())?.height;
  const asked = await height();
  await page.getByRole("radio", { name: "Yes" }).click();
  await expect(footer.getByText("nothing was sent")).toBeVisible();
  expect(await height()).toBe(asked);
  await page.reload();
  await expect(page.getByText("You said that this helped.")).toBeVisible();
  expect(await height()).toBe(asked);

  // By keys alone: the button goes, and the focus goes on to the answer.
  await page.getByRole("button", { name: "Change your answer" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radio", { name: "Yes" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radio", { name: "No" })).toBeChecked();
  await expect(page.getByRole("textbox", { name: "What was missing?" })).toBeVisible();
});

test("without scripts it asks nothing, and the links are there", async ({ page, browser }) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByRole("link", { name: /^Next/ })).toBeVisible();
  await expect(still.getByText("30 November 2026")).toBeVisible();
  await expect(still.getByText("Did this help?")).toBeHidden();
  await still.context().close();
});

test("on paper there is what it says of the page, and no links", async ({ page }) => {
  await openPiece(page, show);
  await page.emulateMedia({ media: "print" });
  const footer = page.locator("footer");
  await expect(footer.locator("time")).toBeVisible();
  await expect(footer.getByText("Version", { exact: false }).last()).toBeVisible();
  for (const link of await footer.locator("a, button, input").all())
    await expect(link).toBeHidden();
});
