import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/site-footer.fixture", "body{margin:0}");

const placeOf = async (page: Page, footer: string, heading: string) => {
  const box = await page.getByTestId(footer).getByRole("heading", { name: heading }).boundingBox();
  return { x: Math.round(box?.x ?? -1), y: Math.round(box?.y ?? -1) };
};

test("on a narrow phone the groups stand two by two", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const [first, second, third] = [
    await placeOf(page, "open", "Product"),
    await placeOf(page, "open", "Company"),
    await placeOf(page, "open", "Help"),
  ];
  expect(second.y).toBe(first.y);
  expect(second.x).toBeGreaterThan(first.x);
  expect(third.x).toBe(first.x);
  expect(third.y).toBeGreaterThan(first.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("folded groups open one by one on a phone", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const footer = page.getByTestId("fold");
  await expect(footer.getByRole("link")).toHaveCount(0);
  const button = footer.getByRole("button", { name: "Help" });
  expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(footer.getByRole("link")).toHaveCount(2);
});

test("from 640px on they are open, and their headings are no buttons", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 700 });
  await open(page);
  const footer = page.getByTestId("fold");
  await expect(footer.getByRole("button")).toHaveCount(0);
  await expect(footer.getByRole("heading")).toHaveCount(4);
  await expect(footer.getByRole("link")).toHaveCount(8);
});

test("on a phone the links of the last row stay together, below the copyright", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const small = page.getByTestId("small");
  const top = async (text: string) =>
    Math.round((await small.getByText(text, { exact: true }).boundingBox())?.y ?? -1);
  expect(await top("Cookies")).toBe(await top("Accessibility"));
  expect(await top("Cookies")).toBeGreaterThan(await top("© 2026 Tidepool"));
  await page.setViewportSize({ width: 700, height: 700 });
  await expect
    .poll(async () => (await top("Cookies")) - (await top("© 2026 Tidepool")))
    .toBeLessThan(10);
});

test("only the current link stands out, and a long name breaks", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const small = page.getByTestId("small");
  await expect(small.getByRole("link", { name: "Cookies" })).toHaveCSS("font-weight", "400");
  await expect(small.getByRole("link", { name: "Accessibility" })).toHaveCSS("font-weight", "500");
  const brand = small.locator("[data-slot=site-footer-brand]");
  expect(await brand.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});
