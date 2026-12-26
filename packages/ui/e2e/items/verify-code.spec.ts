import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "verify-code", show: "block" };

const boxes = (page: Page) => page.getByRole("textbox");
const button = (page: Page) => page.getByRole("button", { name: "Go on" });
const typed = (page: Page) =>
  boxes(page).evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value).join(""));

test("leaves a wrong code to be read, says why once, and begins another with the next key", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const heard = await listen(page);
  const before = await button(page).boundingBox();
  await boxes(page).first().focus();
  await page.keyboard.type("111111");
  await expect(boxes(page).first()).toHaveAttribute("aria-invalid", "true");
  await expect(boxes(page).first()).toBeFocused();
  expect(await typed(page)).toBe("111111");
  // The focus was in the group all the time, so a region has to say it.
  await expect
    .poll(heard)
    .toEqual(["That isn’t the code. Look again and type it anew. 3 tries are left."]);
  expect(await button(page).boundingBox()).toEqual(before);
  await page.keyboard.type("123456");
  await expect(page.getByText("This is a sample")).toBeVisible();
  expect(await typed(page)).toBe("123456");
});

test("takes a pasted message, and keeps the focus while the code is checked", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await boxes(page).first().focus();
  await boxes(page)
    .first()
    .evaluate((box) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData(
        "text/plain",
        "Your code for Tolmere is 482 913. It works for a while.",
      );
      const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      // Firefox takes no data from whoever makes the event.
      Object.defineProperty(paste, "clipboardData", { value: clipboardData });
      box.dispatchEvent(paste);
    });
  await expect(button(page)).toHaveAttribute("aria-busy", "true");
  expect(await typed(page)).toBe("482913");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("data-slot"))).toBe(
    "otp-field-slot",
  );
  await expect(page.getByText("This is a sample")).toBeVisible();
});

test("has six boxes in one row on a small phone, with the button above its keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await openPiece(page, show);
  await boxes(page).first().focus();
  const tops = await boxes(page).evaluateAll((all) =>
    all.map((one) => Math.round(one.getBoundingClientRect().top)),
  );
  expect(new Set(tops).size).toBe(1);
  await expect(button(page)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("clears the boxes for a new code, and says that the old one is no good", async ({ page }) => {
  await page.clock.install();
  await openPiece(page, show);
  await boxes(page).first().focus();
  await page.keyboard.type("333333");
  await page.clock.runFor(1000);
  await expect(button(page)).toHaveAttribute("aria-disabled", "true");
  await page.clock.runFor(31_000);
  const heard = await listen(page);
  await page.getByRole("button", { name: "Send a new code" }).click();
  await page.clock.runFor(1000);
  await expect(page.getByText("The old one no longer works.")).toBeVisible();
  expect(await typed(page)).toBe("");
  await expect(button(page)).not.toHaveAttribute("aria-disabled", "true");
  expect(await heard()).toContain("A new code is on its way. The old one no longer works.");
});

test("without scripts: says so in place of the boxes", async ({ browser, page }) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByText(/needs JavaScript/)).toBeVisible();
  await expect(button(still)).toBeHidden();
  await still.context().close();
});
