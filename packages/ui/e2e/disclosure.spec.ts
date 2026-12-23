import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("disclosure");

/** The names of the open sections in `form`. */
const openSections = (form: Locator) =>
  form.locator('button[aria-expanded="true"]:not([role])').allTextContents();

const order = (form: Locator) => form.getByRole("button", { name: "Order" }).click();

test.describe("an invalid field in a closed section", () => {
  test("opens the first section that has one, and takes the focus", async ({ page }) => {
    await open(page);
    for (const id of ["two", "linked"]) {
      const form = page.getByTestId(id);
      await order(form);
      await expect(form.getByLabel("Postcode"), id).toBeFocused();
      await expect(form.getByLabel("Postcode"), id).toBeVisible();
      expect(await openSections(form), id).toEqual(["Shipping"]);
      await form.getByLabel("Postcode").fill("1000");
      await order(form);
      await expect(form.getByLabel("Card"), id).toBeFocused();
      expect(await openSections(form), id).toEqual(["Billing"]);
    }
  });

  test("stays closed while a field before it is invalid", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("outside-first");
    await order(form);
    await expect(form.getByLabel("Email")).toBeFocused();
    expect(await openSections(form)).toEqual([]);
  });

  test("opens for a script's reportValidity()", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("two");
    await form.evaluate((el) => (el as HTMLFormElement).reportValidity());
    await expect(form.getByLabel("Postcode")).toBeFocused();
    expect(await openSections(form)).toEqual(["Shipping"]);
  });

  test("opens for a Checkbox and a Select, in a controlled accordion", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("controls");
    await order(form);
    await expect(form.getByRole("checkbox", { name: "Agree" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Terms"]);
    await form.getByRole("checkbox", { name: "Agree" }).click();
    await order(form);
    await expect(form.getByRole("combobox", { name: "Country" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Country"]);
  });

  test("opens in a Collapsible, and the caller hears the event too", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("collapsible");
    await order(form);
    await expect(form.getByLabel("Reference")).toBeFocused();
    await expect(form.getByText("the invalid event")).toBeVisible();
    expect(await openSections(form)).toEqual(["Kept"]);
    await form.getByLabel("Reference").fill("A1");
    await order(form);
    await expect(form.getByLabel("Note")).toBeFocused();
    expect(await openSections(form)).toEqual(["Kept", "Found"]);
  });

  test("opens every section around it", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("nested");
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    expect(await openSections(form)).toEqual(["Delivery", "Shipping"]);
  });
});

// Base UI's Form turns the browser's own validation off, so no field gets an `invalid` event.
test.describe("an invalid field in a closed section of a Form", () => {
  test("opens the first section that has one, each time the form is sent", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("form");
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    expect(await openSections(form)).toEqual(["Shipping"]);
    await form.getByRole("button", { name: "Shipping" }).click();
    await expect(form.getByLabel("Postcode")).toBeHidden();
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    await form.getByLabel("Postcode").fill("1000");
    await order(form);
    await expect(form.getByLabel("Card")).toBeFocused();
    expect(await openSections(form)).toEqual(["Billing"]);
  });

  test("opens for a Checkbox, a Radio Group and a validate function", async ({ page }) => {
    await open(page);
    const form = page.getByTestId("form-controls");
    await order(form);
    await expect(form.getByRole("checkbox", { name: "Agree" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Terms"]);
    await form.getByRole("checkbox", { name: "Agree" }).click();
    await order(form);
    await expect(form.getByRole("radio", { name: "Pro" })).toBeFocused();
    expect(await openSections(form)).toEqual(["Terms", "Plan"]);
    await page.keyboard.press("Space");
    await order(form);
    await expect(form.getByRole("textbox", { name: "Code" })).toBeFocused();
    await expect(form.getByText("Wrong code.")).toBeVisible();
  });

  test("opens when the server's answer marks it, unless the focus has moved on", async ({
    page,
  }) => {
    await open(page);
    const form = page.getByTestId("form-server");
    await order(form);
    await expect(form.getByLabel("Postcode")).toBeFocused();
    await expect(form.getByText("We don't deliver there.")).toBeVisible();

    await open(page);
    await order(form);
    await form.getByLabel("Email").focus();
    await expect(form.getByLabel("Postcode")).toHaveAttribute("aria-invalid", "true");
    await expect(form.getByLabel("Email")).toBeFocused();
    expect(await openSections(form)).toEqual([]);
  });
});
