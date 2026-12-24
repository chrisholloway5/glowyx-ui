import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/country-select.fixture", "body{margin:0}");

test("the list opens at the chosen country, and Enter takes the best match", async ({ page }) => {
  await openPage(page);
  const input = page.getByRole("combobox", { name: "Country" });
  await input.click();
  await expect(page.getByRole("option", { name: "Portugal" })).toBeInViewport();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("holl");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("Netherlands");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(input).toBeFocused();
  const sent = () =>
    page
      .locator("form")
      .evaluate((form: HTMLFormElement) => new FormData(form).getAll("country").join());
  expect(await sent()).toBe("NL");
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(input).toHaveValue("Portugal");
  expect(await sent()).toBe("PT");
});

test("the names have room below a narrow field, inside the window", async ({ page }) => {
  await openPage(page);
  await page.getByRole("combobox", { name: "Code" }).click();
  const popup = page.locator("[data-slot=combobox-content]");
  await expect(popup).toHaveCSS("opacity", "1");
  const box = await popup.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(256);
  expect(box?.x).toBeGreaterThanOrEqual(0);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("it is the system's own select", async ({ page }) => {
    await openPage(page);
    const select = page.locator("select").first();
    await expect(select).toHaveValue("PT");
    await select.selectOption("NL");
    await expect(select.locator("option:checked")).toHaveText("Netherlands");
    // Safari zooms in on anything smaller.
    await expect(select).toHaveCSS("font-size", "16px");
  });
});
