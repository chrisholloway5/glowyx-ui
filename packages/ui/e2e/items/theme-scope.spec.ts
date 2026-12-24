import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("theme-scope");

const variable = (element: Locator, name: string) =>
  element.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name).trim(), name);

/** Opens each kind of popup, and gives the background and the colour scheme of each. */
async function popups(page: Page) {
  const looks: string[] = [];
  const look = async (popup: Locator) => {
    await expect(popup).toBeVisible();
    looks.push(
      await popup.evaluate((el) => {
        const { backgroundColor, colorScheme } = getComputedStyle(el);
        return `${backgroundColor} ${colorScheme}`;
      }),
    );
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
  };
  await page.getByRole("button", { name: "Menu" }).click();
  await look(page.getByRole("menu"));
  await page.getByRole("button", { name: "Tooltip" }).hover();
  await look(page.locator("[data-slot=tooltip-content]"));
  await page.getByRole("button", { name: "Dialog" }).click();
  await look(page.getByRole("dialog"));
  return looks;
}

test("a menu, a tooltip and a dialog look like the part they are opened from @engines", async ({
  page,
}) => {
  await open(page, "PagePopups");
  const light = await popups(page);
  expect(light).toEqual(Array(3).fill(expect.stringMatching(/ light$/)));

  await open(page, "Dark");
  const dark = await popups(page);
  expect(dark).toEqual(Array(3).fill(expect.stringMatching(/ dark$/)));
  expect(dark[0]).not.toBe(light[0]);

  await open(page, "Nested", { dark: true });
  expect(await popups(page)).toEqual(light);
});

test("the nearest scope counts, and what it leaves out goes on from outside", async ({ page }) => {
  await open(page, "Nested");
  const at = (name: string) => variable(page.getByTestId(name), "--background");
  const pageLight = await variable(page.locator("html"), "--background");
  expect(await at("inner")).toBe(pageLight);
  expect(await at("outer")).not.toBe(pageLight);
  // Grey, and dark as the scope around it.
  await expect(page.getByTestId("wireframe")).toHaveCSS("color-scheme", "dark");
  expect(await variable(page.getByTestId("wireframe"), "--radius")).toBe("0rem");
});

test("without a mode it follows the page while it is open", async ({ page }) => {
  await open(page, "Inherit");
  const part = page.getByTestId("part");
  const light = await variable(part, "--background");
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await expect(part).toHaveCSS("color-scheme", "dark");
  expect(await variable(part, "--background")).not.toBe(light);
});
