import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-load-pages");

test("with Load More the keyboard walks the pages to the end @engines", async ({ page }) => {
  await page.route("**/api/books?*", async (route) => {
    const after = Number(new URL(route.request().url()).searchParams.get("after"));
    await route.fulfill({
      json: {
        items: [`Book ${after + 1}`, `Book ${after + 2}`],
        cursor: after < 2 ? String(after + 2) : undefined,
      },
    });
  });
  await open(page, "Books");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Load more" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listitem")).toHaveCount(4);
  // The last page takes the button with it, and the focus goes to what came.
  await expect(page.getByRole("listitem").nth(2)).toBeFocused();
});
