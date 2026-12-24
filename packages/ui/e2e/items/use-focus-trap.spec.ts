import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-focus-trap.fixture");
const tag = "@engines";

test("lets neither Tab nor the mouse out, and gives the focus back", { tag }, async ({ page }) => {
  await open(page);
  const opener = page.getByRole("button", { name: "Open" });
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox")).toBeFocused();
  const outside = page.getByText(/^(Beside|Open|After)$/);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    for (const button of await outside.all()) await expect(button).not.toBeFocused();
  }
  await page.getByText("Beside").click({ force: true });
  await expect(page.getByTestId("presses")).toHaveText("0");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(opener).toBeFocused();
});

test("doesn't scroll the page when it gives the focus back", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open" }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await page
    .getByRole("button", { name: "Close" })
    .evaluate((button: HTMLElement) => button.click());
  await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("leaves a Select inside usable", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open" }).click();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "No" }).click();
  await expect(page.getByRole("combobox")).toHaveText("No");
  await expect(page.getByRole("combobox")).toBeFocused();
  await expect(page.getByText("Beside")).toHaveAttribute("inert");
});

test("still hears Escape after a press on plain text", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open" }).click();
  await page.getByText("Plain text").click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("escapes")).toHaveText("1");
});
