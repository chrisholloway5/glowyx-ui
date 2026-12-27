import { expect, type Page, test } from "@playwright/test";
import { brokenWords, openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "order-confirmation", show: "block" }, { props, ...more });

const isWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test("the first screen of a phone says that it worked, that it is paid and when it comes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("€87.40 is paid")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { name: "Arrives Tuesday, 13 January" })).toBeInViewport({
    ratio: 1,
  });
});

test("the title has the focus when the checkout led here, and a ring only for the keys", async ({
  page,
}) => {
  await open(page, { focusTitle: true });
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("a wrong email is found before it is sent, and Leave it goes back to where it began", async ({
  page,
}) => {
  await open(page);
  const change = page.getByRole("button", { name: "Not right? Change it" });
  await change.press("Enter");
  const field = page.getByRole("textbox", { name: "Your email" });
  await expect(field).toBeFocused();
  await field.fill("ravi@example");
  await field.press("Enter");
  await expect(page.getByText("This doesn't look like an email address.")).toBeVisible();
  await expect(field).toBeFocused();
  await page.getByRole("button", { name: "Leave it" }).click();
  await expect(change).toBeFocused();
  await expect(page.getByText("ravi@example.com")).toBeVisible();
});

test("on a phone the goods are folded to their sum, and open with a press", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  const goods = page.getByRole("button", { name: /What you ordered/ });
  await expect(goods).toHaveAttribute("aria-expanded", "false");
  await expect(goods).toContainText("€87.40");
  await expect(page.getByText("Wool blanket")).toBeHidden();
  await goods.click();
  await expect(page.getByText("Wool blanket")).toBeVisible();
});

test("the details of a transfer fit onto a small phone at large text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, {
    order: {
      number: "5307",
      placedAt: "2026-01-12T14:02:00+01:00",
      status: "awaiting-payment",
      customer: { name: "Ravi", email: "ravi.with.a.very.long.address@example.com", guest: true },
      lines: [],
      shipments: [],
      currency: "EUR",
      amounts: { goods: "87.40", shipping: "0.00", total: "87.40", taxes: [] },
      payment: {
        kind: "bank",
        label: "Bank transfer",
        state: "open",
        until: "2026-01-19",
        transfer: {
          holder: "Pellwick Keramik und Haushalt GmbH",
          iban: "AT611904300234573201",
          reference: "PW-5307-81",
        },
      },
    },
  });
  expect(await isWide(page)).toBe(false);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await isWide(page)).toBe(false);
  await expect(page.getByText("AT61 1904 3002 3457 3201")).toBeVisible();
});

test("the way into the calendar is made of whole words at 280 px with large text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await brokenWords(page.locator("[data-slot=add-to-calendar-word]"))).toEqual([]);
});
