import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("form");

test("the wrong field that gets the focus is in the window, with its label and what is wrong", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await open(page, "Long");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByLabel("Name")).toBeFocused();
  for (const part of [page.getByText("Name", { exact: true }), page.getByText("Enter your name.")])
    await expect(part).toBeInViewport({ ratio: 1 });
});
