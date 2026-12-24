import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/model-settings.fixture");

const slider = (page: Page) => page.getByRole("slider", { name: "Temperature" });
const number = (page: Page, name: string) => page.getByRole("textbox", { name });
const value = (page: Page) => page.locator("output");

for (const dir of ["ltr", "rtl"] as const) {
  test(`the mark stands under the thumb at the default, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const middle = async (slot: string) => {
      const box = await page.locator(`[data-slot=${slot}]`).boundingBox();
      return (box?.x ?? 0) + (box?.width ?? 0) / 2;
    };
    expect(await middle("model-setting-tick")).toBeCloseTo(await middle("slider-thumb"), 0);
  });
}

test("a slider says that it is untouched, and what it is once it is set", async ({ page }) => {
  await open(page);
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "Default, 0.5");
  await expect(slider(page)).toHaveAccessibleDescription("Default Low is steady.");
  await slider(page).press("ArrowRight");
  await expect(value(page)).toHaveText('{"temperature":0.6}');
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "0.6");
  const cross = page.getByRole("button", { name: "Set Temperature back to default" });
  await cross.press("Enter");
  await expect(value(page)).toHaveText("{}");
  await expect(slider(page)).toBeFocused();
});

test("typing goes to a step at the end, and Enter in the words sends no form", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await number(page, "Temperature").click();
  await page.keyboard.type("0.55");
  await expect(value(page)).toHaveText('{"temperature":0.55}');
  await page.keyboard.press("Tab");
  await expect(value(page)).toHaveText('{"temperature":0.6}');
  await expect(number(page, "Temperature")).toHaveValue("0.6");

  await number(page, "Seed").click();
  await page.keyboard.type("5000");
  await page.keyboard.press("Tab");
  await expect(number(page, "Seed")).toHaveValue("999");

  await number(page, "Stop at").click();
  await page.keyboard.type("END");
  await page.keyboard.press("Enter");
  await expect(value(page)).toHaveText('{"temperature":0.6,"seed":999,"stop":["END"]}');
  await expect(page.getByText("sent")).toHaveCount(0);
  await expect(number(page, "Stop at")).toBeFocused();
});
