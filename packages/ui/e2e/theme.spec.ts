import { expect, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("theme");

test("the browser's own parts follow the dark class", async ({ page }) => {
  const scheme = () =>
    page.getByLabel("Starts").evaluate((input) => getComputedStyle(input).colorScheme);
  await open(page);
  expect(await scheme()).toBe("light");
  await open(page, { dark: true });
  expect(await scheme()).toBe("dark");
});

test("a shadow root with our stylesheet has the theme's colours, light and dark", async ({
  page,
}) => {
  await open(page);
  // Nothing on the page around it may hand the widget its colours.
  await page.addStyleTag({
    content: ":root { --primary: initial; --primary-foreground: initial }",
  });
  const button = page.getByRole("button", { name: "Subscribe" });
  const background = () => button.evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect.poll(background).toBe("oklch(0.5 0.22 265)");
  await page.locator("#widget").evaluate((host) => host.classList.add("dark"));
  await expect.poll(background).toBe("oklch(0.7 0.16 265)");
});
