import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-scroll-progress.fixture");
const host = "html{overflow-anchor:none}body{margin:0}";
test.use({ viewport: { width: 800, height: 600 } });

test("follows an element that moves itself through the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { host });
  const item = page.getByTestId("page");
  await expect(item).toHaveText("0.000");
  // It begins at 700px, and its middle meets the view's at 450px, whatever it has moved meanwhile.
  await page.evaluate(() => scrollTo(0, 450));
  await expect(item).toHaveText("0.500");
  await expect(item).toHaveAttribute("data-offset", "450");
  const calls = await item.getAttribute("data-calls");
  await page.waitForTimeout(150);
  await expect(item).toHaveAttribute("data-calls", calls ?? "");

  await page.evaluate(() => scrollTo(0, 3000));
  await expect(item).toHaveText("1.000");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(item).toHaveText("0.000");
});

test("measures again when a late picture pushes it down", { tag: "@engines" }, async ({ page }) => {
  await open(page, { host });
  await page.evaluate(() => scrollTo(0, 450));
  await expect(page.getByTestId("page")).toHaveText("0.500");
  await page.getByRole("button", { name: "Show the picture" }).click();
  await expect(page.getByTestId("page")).toHaveText((250 / 700).toFixed(3));
});

test("goes over to a list once there is something to scroll in it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { host });
  const listed = page.getByTestId("listed");
  await page.evaluate(() => scrollTo(0, 550));
  await expect(listed).toHaveAttribute("data-offset", "550");
  await page.getByRole("button", { name: "Fill the list" }).click();
  await page.getByTestId("list").evaluate((el) => el.scrollTo(0, 50));
  // Its first edge has gone 200px through the list and 50px beyond, of 300px in all.
  await expect(listed).toHaveAttribute("data-offset", "50");
  await expect(listed).toHaveText((250 / 300).toFixed(3));
});
