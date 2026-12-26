import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-security", show: "block" };
const odd = {
  id: "odd",
  text: "Signed in on Unknown device",
  place: "Lisbon, Portugal",
  at: "2026-06-18T03:12:00Z",
  isOdd: true,
};

test("leads through the three steps with the keyboard alone", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show, { props: { events: [odd] } });
  await page.getByRole("button", { name: "No, secure my account" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Sign out everywhere else" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Choose a new password" })).toBeFocused();
  await expect(page.getByRole("status")).toContainText("This is a sample: nobody was signed out");
});

test("gives each row's button a height that a thumb hits, and keeps it in the page", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const link of await page
      .getByRole("region", { name: "How you get in" })
      .getByRole("link")
      .all()) {
      const box = await link.boundingBox();
      if (!box) throw new Error("It should be there");
      expect(box.height, `at ${width} px`).toBeGreaterThanOrEqual(32);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  }
});
