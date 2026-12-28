import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "invite-team", show: "block" };

test("takes addresses from the keyboard, sends the good ones and keeps the wrong one", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const field = page.getByRole("textbox", { name: "Email addresses" });
  await field.focus();
  await page.keyboard.type("mara@example.com,theo@example.com,kofi@harbour");
  await page.keyboard.press("Enter");
  await expect(page.getByText("2 more seats are needed. They cost $24.00 a month")).toBeVisible();
  // The field is empty now, so this sends.
  await page.keyboard.press("Enter");
  await expect(page.getByText("This is a sample: no email was sent").first()).toBeVisible();
  await expect(page.locator("[data-slot=tags-input-tag]")).toHaveCount(1);
  await expect(field).toBeFocused();
});

test("takes three hundred rows out of a table at once, also on a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  const field = page.getByRole("textbox", { name: "Email addresses" });
  await field.focus();
  const rows = Array.from({ length: 300 }, (_, i) => `Person ${i}\tperson.${i}@example.org\tOslo`);
  await field.evaluate(
    (box, text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", text);
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      // Firefox takes none from a script.
      Object.defineProperty(event, "clipboardData", { value: clipboardData });
      box.dispatchEvent(event);
    },
    `Name\tMail\tTown\n${rows.join("\n")}`,
  );
  await expect(page.getByRole("button", { name: "Send 300 invitations" })).toBeVisible();
  await expect(page.getByText("300 more seats are needed. They cost $3,600.00")).toBeVisible();
  await expect(page.getByText("Name Mail Town: This isn’t a whole address")).toBeVisible();
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(wide).toBe(false);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=tags-input-tag]")).toHaveCount(1);
  await expect(field).toBeFocused();
});

test("makes a link, says how long it works, and turns it off", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("combobox", { name: "Whoever joins comes as" }).click();
  await page.getByRole("option", { name: "Guest" }).click();
  await page.getByRole("button", { name: "Make a link" }).click();
  await expect(page.getByRole("heading", { name: "Or share a link" })).toBeFocused();
  await expect(page.getByText(/Whoever joins comes as Guest\. It works until/)).toBeVisible();
  await page.getByRole("button", { name: "Turn the link off" }).click();
  await expect(page.getByRole("button", { name: "Make a link" })).toBeVisible();
});
