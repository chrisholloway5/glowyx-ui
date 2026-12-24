import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/password-field.fixture");

test("showing the password keeps the caret, the selection and the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const input = page.getByLabel("Password", { exact: true });
  const marked = () =>
    input.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]);
  await input.focus();
  await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(2, 6));
  const frame = await page.locator("[data-slot=password-field]").boundingBox();
  for (const [name, type] of [
    ["Show password", "text"],
    ["Hide password", "password"],
  ] as const) {
    await page.getByRole("button", { name }).click();
    await expect(input).toHaveAttribute("type", type);
    await expect(input).toBeFocused();
    expect(await marked()).toEqual([2, 6]);
  }
  expect(await page.locator("[data-slot=password-field]").boundingBox()).toEqual(frame);
  await page.keyboard.type("X");
  await expect(input).toHaveValue("l1Xlum-tart");
});

test("the input ends before the button, where password managers put their own", async ({
  page,
}) => {
  await openPage(page);
  const input = await page.getByLabel("Password", { exact: true }).boundingBox();
  const button = await page.getByRole("button").boundingBox();
  expect((input?.x ?? 0) + (input?.width ?? 0)).toBeLessThanOrEqual(button?.x ?? 0);
});

test("the browser sends it from a password input", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Show password" }).click();
  const sent = await page.locator("form").evaluate(
    (form: HTMLFormElement) =>
      new Promise((resolve) => {
        // The last thing that runs before the browser reads the form.
        window.addEventListener("submit", (event) => {
          event.preventDefault();
          const input = form.elements.namedItem("password") as HTMLInputElement;
          resolve([input.type, input.value]);
        });
        form.requestSubmit();
      }),
  );
  expect(sent).toEqual(["password", "l1O0-plum-tart"]);
});
