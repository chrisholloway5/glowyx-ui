import { expect, test } from "@playwright/test";
import button from "../src/content/items/button";
import { combinations } from "../src/content/variants";

test("a page loads the drawings of its variants when somebody asks for them", async ({ page }) => {
  const count = combinations(button.variants).length;
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(request.url());
  });
  await page.goto("/docs/components/button/", { waitUntil: "networkidle" });
  const section = page.getByRole("region", { name: "Variants" });
  await expect(section.getByRole("listitem")).toHaveCount(0);
  const before = scripts.length;

  await section.getByRole("button", { name: `Show all ${count} variants` }).focus();
  await page.keyboard.press("Enter");
  await expect(section.getByRole("listitem")).toHaveCount(count);
  expect(scripts.length).toBeGreaterThan(before);
  await expect(section.getByRole("list")).toHaveCount(button.variants.axes.variant.length);

  const hide = section.getByRole("button", { name: "Hide the variants" });
  await expect(hide).toBeFocused();
  await hide.press("Enter");
  await expect(section.getByRole("listitem")).toHaveCount(0);
});

test("a component without variants says nothing of them", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  await expect(page.getByRole("heading", { name: "Props" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Variants" })).toHaveCount(0);
});
