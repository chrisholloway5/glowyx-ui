import { expect, test } from "@playwright/test";

test("the theme button switches and remembers dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("the wireframe button goes with either theme, and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs/components/button/");
  const html = page.locator("html");
  const wireframe = page.getByRole("button", { name: "Wireframe" });
  await expect(wireframe).toHaveAttribute("aria-pressed", "false");
  await wireframe.click();
  await expect(html).toHaveClass(/\bwireframe\b/);
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.reload();
  await expect(html).toHaveClass(/\bwireframe\b/);
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(wireframe).toHaveAttribute("aria-pressed", "true");
  await wireframe.click();
  await expect(html).not.toHaveClass(/\bwireframe\b/);
  await expect(html).toHaveClass(/\bdark\b/);
});

test("a template in its frame follows the theme and the wireframe switch at once", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs/blocks/analytics-dashboard/");
  const inside = page.frameLocator("iframe").locator("html");
  await expect(inside).toHaveClass(/framed/);
  await expect(inside).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(inside).toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Wireframe" }).click();
  await expect(inside).toHaveClass(/\bwireframe\b/);
});
