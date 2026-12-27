import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-members", show: "block" };

test("changes a role from the keyboard, and takes one back that the server refuses", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const role = page.getByRole("combobox", { name: "Role of Tendai Muroyi" });
  await role.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(role).toHaveText("Guest");
  await expect(page.getByText("This is a sample: nobody was changed.").first()).toBeVisible();
  await expect(role).toBeFocused();

  const refused = page.getByRole("combobox", { name: /^Role of Wilhelmina/ });
  await refused.click();
  await page.getByRole("option", { name: /^Editor/ }).click();
  await expect(page.getByRole("alert")).toHaveText("They approve a plan right now.");
  await expect(refused).toHaveText("Admin");
});

test("removes somebody after a question, and goes on to the next row", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("button", { name: "Actions for Tendai Muroyi" }).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  const question = page.getByRole("alertdialog", { name: "Remove Tendai Muroyi?" });
  await expect(question).toContainText("Their 14 plans stay here and go to you.");
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
  await question.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("row", { name: /Tendai/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Layla Haddadin/ })).toBeFocused();
});

test("has the same in a sheet on a phone, and finds people by their name", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, show);
  await expect(page.getByRole("combobox", { name: "Role of Tendai Muroyi" })).toBeHidden();
  await page.getByRole("searchbox", { name: "Search people" }).fill("tendai");
  await expect(page.getByRole("row")).toHaveCount(2);
  const row = page.getByRole("button", { name: /^Tendai Muroyi/ });
  await row.click();
  const sheet = page.getByRole("dialog", { name: "Tendai Muroyi" });
  await expect(sheet.getByRole("combobox", { name: "Role of Tendai Muroyi" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Remove" })).toBeVisible();
  await sheet.getByRole("button", { name: "Suspend" }).click();
  await expect(sheet.getByRole("button", { name: "Let back in" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(row).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("breaks an address at its signs on a phone, and not before its last letter", {
  tag: "@engines",
}, async ({ page }) => {
  const email = "ada.berg@post.haverling.example";
  const members = [{ id: "ada", name: "Ada Berg", email, role: "owner", status: "active" }];
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, show, { props: { members, me: "ada" } });
  // A font with the same widths everywhere.
  await page.addStyleTag({ content: "body *{font-family:Arial,sans-serif}" });
  const row = page.locator("[data-member=ada]");
  await expect(row).toContainText(email);
  const lines = await row.evaluate((element, address) => {
    const place = [...element.querySelectorAll("span")]
      .reverse()
      .find(({ textContent }) => textContent === address);
    const lines: string[] = [];
    let last = Number.NaN;
    const texts = document.createTreeWalker(place as Node, NodeFilter.SHOW_TEXT);
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      for (const [at, letter] of [...(text.textContent ?? "")].entries()) {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        const { top } = range.getBoundingClientRect();
        if (top !== last) lines.push("");
        last = top;
        lines[lines.length - 1] += letter;
      }
    }
    return lines;
  }, email);
  expect(lines.length).toBeGreaterThan(1);
  for (const line of lines.slice(1)) expect(line, lines.join(" | ")).toMatch(/^[@.]/);
});
