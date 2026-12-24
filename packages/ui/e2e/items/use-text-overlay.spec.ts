import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-text-overlay.fixture");

const missOf = (page: Page, name: string, by: "line" | "word" | "letter") =>
  page.evaluate(([name, by]) => window.copyMissOf(name, by), [name, by] as const);

test("copies lie on the letters of the text", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  // WebKit says where text stands in whole pixels, and lays it out in 64ths of one.
  const limit = browserName === "webkit" ? 1.02 : 0.5;
  await open(page);
  for (const name of [
    "block",
    "inline",
    "rich",
    "justified",
    "arabic",
    "hyphen",
    "small",
    "centred",
  ]) {
    for (const by of ["line", "word"] as const) {
      const { copies, off } = await missOf(page, name, by);
      expect(copies, `${name} by ${by}`).toBeGreaterThan(1);
      expect(off, `${name} by ${by}`).toBeLessThan(limit);
    }
  }
  expect((await missOf(page, "block", "letter")).off).toBeLessThan(limit);
});

test("a narrower text shows itself again", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await missOf(page, "block", "word");
  const layer = page.getByTestId("block").locator("[aria-hidden]");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
  await expect(layer.locator("> *").first()).toBeAttached();
  await page.getByRole("button", { name: "Narrower" }).click();
  await expect(layer).toBeEmpty();
  expect(
    await page
      .getByTestId("block")
      .locator("> *")
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
  ).toBe("1");
});

test("Tab goes past the copies, into the text", async ({ page }) => {
  await open(page);
  await missOf(page, "rich", "word");
  await page.getByRole("button", { name: "Narrower" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("a#late")).toBeFocused();
  await expect(page.getByTestId("rich").locator("[aria-hidden]")).toBeEmpty();
});
