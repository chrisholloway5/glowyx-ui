import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/near-control.fixture");

const on = "3px";
const spacing = (page: Page, text: string) => expect(page.getByText(text, { exact: true }));
/** Near a corner of the element: in its padding, away from the words. */
const corner = { position: { x: 6, y: 6 }, force: true };

test("the whole control answers the mouse", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Order" }).hover(corner);
  await spacing(page, "Order").toHaveCSS("letter-spacing", on);
  await spacing(page, "Menu").not.toHaveCSS("letter-spacing", on);
  await page.getByRole("link").hover(corner);
  await spacing(page, "Menu").toHaveCSS("letter-spacing", on);
  await spacing(page, "Order").not.toHaveCSS("letter-spacing", on);

  await page.getByText("Sold out").hover({ force: true });
  await spacing(page, "Sold out").not.toHaveCSS("letter-spacing", on);

  // Without a control around it, the text itself.
  await page.getByRole("paragraph").hover(corner);
  await spacing(page, "Open until ten").not.toHaveCSS("letter-spacing", on);
  await page.getByText("Open until ten").hover();
  await spacing(page, "Open until ten").toHaveCSS("letter-spacing", on);
});

test("the keyboard's focus counts, a click's doesn't", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Order" }).click();
  await page.mouse.move(700, 500);
  await expect(page.getByRole("button", { name: "Order" })).toBeFocused();
  await spacing(page, "Order").not.toHaveCSS("letter-spacing", on);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link")).toBeFocused();
  await spacing(page, "Menu").toHaveCSS("letter-spacing", on);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("a tap leaves nothing behind", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Order" }).tap();
    await spacing(page, "Order").not.toHaveCSS("letter-spacing", on);
  });
});
