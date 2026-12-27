import { expect, test } from "@playwright/test";
import { brokenWords, openPiece } from "./page.js";

const show = { id: "settings-billing", show: "block" };

test("changes who gets the bill in place, from the keyboard", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  const change = page.getByRole("button", { name: "Change who gets the bill" });
  await change.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Company or name" })).toBeFocused();
  const email = page.getByRole("textbox", { name: "Email for the bills" });
  await email.fill("nobody");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This isn’t a whole address")).toBeVisible();
  await email.fill("money@harbour.example");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(change).toBeFocused();
  await expect(page.getByText("money@harbour.example")).toBeVisible();
  await expect(page.getByText("This is a sample: nothing was changed.").first()).toBeVisible();
});

test("asks before typed words are lost", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("button", { name: "Change who gets the bill" }).click();
  await page.getByRole("textbox", { name: "Tax number" }).fill("GB 123");
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "/elsewhere";
    link.textContent = "Elsewhere";
    document.body.prepend(link);
  });
  await page.getByRole("link", { name: "Elsewhere" }).click();
  await expect(page.getByRole("alertdialog", { name: "Leave without saving?" })).toBeVisible();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByRole("textbox", { name: "Tax number" })).toHaveValue("GB 123");
});

test("cuts no word of the card, the use and the bills on a phone with large text", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openPiece(page, show);
  // A page round it keeps some room at its sides. The font is one with the same widths everywhere.
  await page.addStyleTag({
    content: "html{font-size:200%}body{padding-inline:20px}body *{font-family:Arial,sans-serif}",
  });
  for (const name of ["How it is paid", "What you use", "Bills"]) {
    const region = page.getByRole("region", { name, exact: true });
    await expect(region).toBeVisible();
    expect(await brokenWords(region.locator("p, a, bdi, [data-slot=meter-label]")), name).toEqual(
      [],
    );
  }
});
