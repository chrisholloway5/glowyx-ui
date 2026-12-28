import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("checkout-parts");

const part = (page: Page, name: string) => page.locator(`[data-slot=checkout-${name}]`);
const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
/** By its place, as its words change while it waits. */
const order = (page: Page) => page.locator("[data-slot=pay-button-button]");
const box = async (page: Page, name: string) => {
  const { x = 0, y = 0, width = 0 } = (await part(page, name).boundingBox()) ?? {};
  return { start: Math.round(x), top: Math.round(y), end: Math.round(x + width) };
};

/** Everything that this page has put down in the browser, whoever wrote it. */
const stored = (page: Page) =>
  page.evaluate(async () => {
    const databases = await indexedDB.databases();
    return JSON.stringify([
      { ...sessionStorage },
      { ...localStorage },
      document.cookie,
      databases.map(({ name }) => name),
    ]);
  });

test("one line above the fields, or a column beside them, and one total", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 700 });
  await open(page, "Filled");
  await expect(part(page, "summary-bar")).toBeVisible();
  await expect(part(page, "summary-bar")).toContainText("€63.90");
  await expect(part(page, "aside")).toBeHidden();

  await page.setViewportSize({ width: 1024, height: 700 });
  await expect(part(page, "summary-bar")).toBeHidden();
  await expect(part(page, "aside")).toBeVisible();
  await page.getByRole("radio", { name: /By courier/ }).click();
  await expect(part(page, "aside")).toContainText("€68.90");
  await expect(order(page)).toContainText("€68.90");
  expect((await box(page, "aside")).start).toBe((await box(page, "main")).end);

  // The summary stays in sight, while its ground goes on to the foot of the page.
  await order(page).scrollIntoViewIfNeeded();
  await expect(part(page, "aside-column")).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(part(page, "summary-bar")).toContainText("€68.90");
  await expect(part(page, "aside")).toBeHidden();
});

test("the first heading stands as high as the one beside it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "Empty");
  const middle = (name: string) =>
    page.getByRole("heading", { name }).evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      return top + height / 2;
    });
  expect(Math.abs((await middle("Contact")) - (await middle("Order summary")))).toBeLessThan(4);
});

test("from right to left the summary stands on the left", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "Empty", { dir: "rtl" });
  const [aside, main] = [await box(page, "aside"), await box(page, "main")];
  expect(aside.start).toBe(0);
  expect(aside.end).toBe(main.start);
  expect(main.end).toBe(1280);
});

test("nothing is too wide at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Empty");
  await page.getByRole("checkbox", { name: "The billing address is the same" }).click();
  await page.getByRole("button", { name: /^Order summary/ }).click();
  await order(page).click();
  await expect(page.locator("[data-slot=error-summary]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a reload keeps what was entered, and never the payment", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Empty");
  await field(page, "Email").fill("ida@example.com");
  await field(page, "Full name").fill("Ida");
  await page.getByRole("radio", { name: /By courier/ }).click();
  await field(page, "Your words").fill("Ring twice");
  await field(page, "Card number").fill("4242 4242");
  await page.reload();
  await expect(part(page, "restored")).toContainText("What you entered before is filled in again.");
  expect(await stored(page)).toContain("ida@example.com");
  // Without the time it was stored at, which can have the same digits.
  expect((await stored(page)).replace(/at\W+\d{13}/g, "")).not.toMatch(/4242|payment/i);
  await expect(field(page, "Email")).toHaveValue("ida@example.com");
  await expect(field(page, "Full name")).toHaveValue("Ida");
  await expect(field(page, "Your words")).toHaveValue("Ring twice");
  await expect(page.getByRole("radio", { name: /By courier/ })).toBeChecked();
  await expect(part(page, "summary-bar")).toContainText("€68.90");
  // The fields were made anew. The provider's page wasn't, or it would ask for everything again.
  expect(await page.evaluate(() => (window as { loads?: number }).loads)).toBe(1);

  await page.getByRole("button", { name: "Start afresh" }).click();
  await expect(field(page, "Email")).toHaveValue("");
  await expect(page.getByRole("radio", { name: /By courier/ })).not.toBeChecked();
  await expect(part(page, "column")).toBeFocused();
  await page.reload();
  await expect(page.locator("html[data-hydrated]")).toHaveCount(1);
  await expect(part(page, "restored")).toBeEmpty();
  expect(await stored(page)).not.toContain("ida@example.com");
});

test("Enter with a wrong field places nothing, and the summary leads to the field", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Filled");
  await field(page, "Email").fill("");
  await field(page, "Full name").press("Enter");
  const link = page.locator("[data-slot=error-summary]").getByRole("link", { name: /email/i });
  await expect(link).toBeVisible();
  await expect(page.getByTestId("orders")).toHaveText("0");
  await link.click();
  await expect(field(page, "Email")).toBeFocused();
  await field(page, "Email").fill("ida@example.com");
  await field(page, "Email").press("Enter");
  await expect(page.getByTestId("orders")).toHaveText("1");
});

test("a double press places one order, also when Enter follows it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Filled");
  await order(page).dblclick();
  await field(page, "Email").press("Enter");
  await order(page).press("Enter");
  await expect(page.getByTestId("orders")).toHaveText("1");
  await page.getByRole("button", { name: "The server answers" }).click();
  await expect(order(page)).toHaveAccessibleName(/Paid|Order placed/);
  // Out of use by now, which a hand on the mouse doesn't wait for.
  await order(page).dblclick({ force: true });
  await field(page, "Email").press("Enter");
  await expect(page.getByTestId("orders")).toHaveText("1");
});
