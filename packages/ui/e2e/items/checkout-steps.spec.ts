import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const ida = {
  email: "ida@example.com",
  "delivery.name": "Ida Berg",
  "delivery.line1": "Lindengasse 3",
  "delivery.postalCode": "1070",
  "delivery.city": "Vienna",
  "delivery.country": "AT",
};

const open = (page: Page, props: Record<string, unknown> = {}) =>
  openPiece(page, { id: "checkout-steps", show: "block" }, { props });

const step = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`^\\d, ${name}`) });
const next = (page: Page, name: string) =>
  step(page, name).getByRole("button", { name: "Continue" });
const openStep = (page: Page) => page.locator("[data-slot=checkout-section][aria-current=step]");

const heading = (page: Page) => openStep(page).locator("[data-slot=checkout-section-title]");

async function fillContact(page: Page) {
  const contact = step(page, "Who and where");
  await contact.getByRole("textbox", { name: "Email" }).fill(ida.email);
  await contact.getByRole("textbox", { name: "Full name" }).fill("Ida Berg");
  await contact.getByRole("textbox", { name: "Street and number" }).fill("Lindengasse 3");
  await contact.getByRole("textbox", { name: "Postcode" }).fill("1070");
  await contact.getByRole("textbox", { name: "Town" }).fill("Vienna");
}

test("a guest gets from the email to the thanks on a phone, one heading after the other", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  await fillContact(page);
  await next(page, "Who and where").click();
  await expect(heading(page)).toContainText("Delivery");
  await expect(heading(page)).toBeFocused();
  await expect(heading(page)).toBeInViewport();
  await expect(step(page, "Who and where")).toContainText("Lindengasse 3");

  await step(page, "Delivery")
    .getByRole("radio", { name: /Before noon/ })
    .click();
  await next(page, "Delivery").click();
  await expect(heading(page)).toContainText("Payment");
  await expect(heading(page)).toBeInViewport();
  await page.getByRole("radio", { name: /^Invoice/ }).click();
  await next(page, "Payment").click();

  const order = page.getByRole("button", { name: "Place order, €251.50" });
  await expect(order).toBeVisible();
  await order.click();
  // Nothing sends it anywhere yet, so the page doesn't thank for an order.
  await expect(page.getByRole("heading", { name: "This is where your order ends" })).toBeFocused();
});

test("where there is one way to send, it counts as chosen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, {
    known: {
      ...ida,
      "delivery.line1": "Keizersgracht 12",
      "delivery.postalCode": "1015 CS",
      "delivery.city": "Amsterdam",
      "delivery.country": "NL",
    },
  });
  await expect(heading(page)).toContainText("Delivery");
  await next(page, "Delivery").click();
  await expect(heading(page)).toContainText("Payment");
  await page.getByRole("radio", { name: /^Invoice/ }).click();
  await next(page, "Payment").click();
  await expect(page.getByRole("button", { name: /^Place order, €/ })).toBeVisible();
});

test("Back goes to the step before with all that was typed, and forward again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await fillContact(page);
  await next(page, "Who and where").click();
  await step(page, "Delivery")
    .getByRole("radio", { name: /Before noon/ })
    .click();
  await next(page, "Delivery").click();
  await expect(heading(page)).toContainText("Payment");

  await page.goBack();
  await expect(heading(page)).toContainText("Delivery");
  await expect(page.getByRole("radio", { name: /Before noon/ })).toBeChecked();
  await page.goBack();
  await expect(heading(page)).toContainText("Who and where");
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(ida.email);
  await page.goForward();
  await expect(heading(page)).toContainText("Delivery");
});

test("a reload brings back what was typed, and nothing of the payment is kept", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await fillContact(page);
  await next(page, "Who and where").click();
  await step(page, "Delivery")
    .getByRole("radio", { name: /Before noon/ })
    .click();
  await next(page, "Delivery").click();
  await page.getByRole("radio", { name: /^Invoice/ }).click();
  const kept = () => page.evaluate(() => JSON.stringify({ ...sessionStorage }));
  await expect.poll(kept).toContain("Lindengasse 3");
  expect(await kept()).not.toMatch(/invoice|method/i);

  await page.reload();
  await expect(page.getByText("What you entered before is filled in again.")).toBeVisible();
  await expect(heading(page)).toContainText("Payment");
  await expect(step(page, "Who and where")).toContainText("Lindengasse 3");
  await expect(step(page, "Delivery")).toContainText("Before noon");
  await expect(page.getByRole("radio", { name: /^Invoice/ })).not.toBeChecked();
});

test("a wrong answer keeps its step open, with the focus on it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  await next(page, "Who and where").click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeFocused();
  await expect(page.getByText("Enter your email address.")).toBeVisible();
  await expect(heading(page)).toContainText("Who and where");
});

test("folded fields are out of the way of Tab, and the sum folds to a line on a phone", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, { known: { ...ida, shipping: "noon" } });
  await expect(heading(page)).toContainText("Payment");
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveCount(0);
  const summary = page.getByRole("region", { name: "What you order" });
  await expect(summary.getByText("Rain coat")).toBeHidden();
  await summary.getByRole("button").click();
  await expect(summary.getByText("Rain coat")).toBeVisible();
  await expect(page.getByRole("region", { name: "Your order" })).toHaveCount(0);
  // Safari's Tab passes by buttons.
  if (browserName === "webkit") return;
  await step(page, "Who and where")
    .getByRole("button", { name: /^Change/ })
    .focus();
  await page.keyboard.press("Tab");
  await expect(step(page, "Delivery").getByRole("button", { name: /^Change/ })).toBeFocused();
});

test("large text in a narrow window leaves room to read what was entered", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, { known: { ...ida, shipping: "noon" } });
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const contact = step(page, "Who and where");
  const entered = contact.locator("[data-slot=checkout-section-entered]");
  const change = contact.getByRole("button", { name: /^Change/ });
  await expect
    .poll(async () => {
      const text = await entered.boundingBox();
      const button = await change.boundingBox();
      return text && button && button.y >= text.y + text.height - 1 && text.width > 150;
    })
    .toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
