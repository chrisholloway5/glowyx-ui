import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/form-value.fixture");

for (const [form, button] of [
  ["form", "Send the form"],
  ["plain", "Send the plain form"],
] as const) {
  test(`a wrong value takes the focus to the control, and a right one is sent: ${form}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    const stars = page.getByTestId(form).getByRole("group");
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(stars.getByRole("button", { name: "1" })).toBeFocused();
    await expect(page.locator("output")).toBeEmpty();
    await stars.getByRole("button", { name: "2" }).click();
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(page.locator("output")).toHaveText(form === "form" ? '{"stars":"2"}' : "stars=2");
  });
}

test("a click on the label takes the focus to the control", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByText("Rating").click();
  await expect(page.getByTestId("form").getByRole("button", { name: "1" })).toBeFocused();
});

test("the unseen input takes no room and doesn't make the page grow", async ({ page }) => {
  await open(page);
  const grows = await page.evaluate(() => {
    const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement;
    return scrollHeight > clientHeight || scrollWidth > clientWidth;
  });
  expect(grows).toBe(false);
  const field = page.getByTestId("form").locator("[data-slot=field]");
  // The label, the control and the gap between them, and nothing after.
  const rest = await field.evaluate(
    (el) =>
      el.getBoundingClientRect().bottom -
      (el.querySelector("fieldset") as Element).getBoundingClientRect().bottom,
  );
  expect(rest).toBeLessThan(3);
});
