import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/phone-input.fixture", "body{margin:0}");
const number = (page: Page) => page.getByRole("textbox", { name: "Phone" });
const sent = (page: Page) =>
  page.locator("form").evaluate((form: HTMLFormElement) => new FormData(form).get("phone"));

test("choosing a country goes on to the number, Escape goes back to the button", async ({
  page,
}) => {
  await openPage(page);
  const country = page.getByRole("combobox", { name: /^Country/ });
  await country.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByPlaceholder("Find a country")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(country).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByPlaceholder("Find a country")).toBeFocused();
  await page.keyboard.type("austria");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(number(page)).toBeFocused();
  await expect(country).toHaveAccessibleName("Country, Austria +43");
  expect(await sent(page)).toBe("+43301234567");
});

test("a press elsewhere closes the list, and the focus stays there", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  await page.getByRole("combobox", { name: /^Country/ }).click();
  const search = page.getByPlaceholder("Find a country");
  await expect(search).toBeFocused();
  await number(page).click();
  await expect(search).toHaveCount(0);
  await expect(number(page)).toBeFocused();
});

test("the caret stays where a digit goes in and where a letter is refused", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const input = number(page);
  await input.focus();
  await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(5, 5));
  await page.keyboard.type("9x8");
  await expect(input).toHaveValue("030 19823 4567");
  expect(await input.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(7);
});

test("the browser holds back half a number and takes people to it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => window.addEventListener("submit", (event) => event.preventDefault()));
  await number(page).fill("030");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(number(page)).toBeFocused();
  expect(await page.locator("form").evaluate((form: HTMLFormElement) => form.checkValidity())).toBe(
    false,
  );
  await page.keyboard.type(" 1234567");
  await number(page).blur();
  expect(await page.locator("form").evaluate((form: HTMLFormElement) => form.checkValidity())).toBe(
    true,
  );
});

test("the list is below the whole field, and its codes stand at the end in both directions", async ({
  page,
}) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await openPage(page, { dir });
    await page.getByRole("combobox", { name: /^Country/ }).click();
    const popup = page.locator("[data-slot=combobox-content]");
    await expect(popup).toHaveCSS("opacity", "1");
    const box = await popup.boundingBox();
    const frame = await page.locator("[data-slot=phone-input]").boundingBox();
    if (!box || !frame) throw new Error("not drawn");
    expect(box.y).toBeGreaterThan(frame.y + frame.height);
    // It may be wider than the field, on the side where the lines end.
    const start = (at: typeof box) => (dir === "ltr" ? at.x : at.x + at.width);
    expect(Math.abs(start(box) - start(frame))).toBeLessThan(2);
    const code = await page.locator("[data-slot=phone-input-calling-code]").first().boundingBox();
    if (!code) throw new Error("not drawn");
    if (dir === "ltr") expect(code.x).toBeGreaterThan(box.x + box.width / 2);
    else expect(code.x + code.width).toBeLessThan(box.x + box.width / 2);
  }
});
