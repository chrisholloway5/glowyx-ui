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
