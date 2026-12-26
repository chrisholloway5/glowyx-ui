import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "blog-author", show: "block" };
const name = "Ines Haddad";

test("takes the person along where they fit into the window", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const heading = page.getByRole("heading", { level: 1, name });
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(heading).toBeInViewport();
  await expect(page.getByRole("link", { name: /as a feed/ })).toBeInViewport({ ratio: 1 });
  // In a low window the end of it couldn't be reached.
  await page.setViewportSize({ width: 1280, height: 600 });
  await expect(heading).not.toBeInViewport();
});

test("lets go of the person while a long text about them is open", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const bio = "She repairs boats and writes about them, whatever the weather. ".repeat(40);
  await openPiece(page, show, { props: { person: { id: "ines", name, bio } } });
  await page.getByRole("button", { name: /^Read on/ }).click();
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(page.getByRole("heading", { level: 1, name })).not.toBeInViewport();
});

test("opens the piece from its row, and the other writer from their name", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const row = page.getByRole("listitem").filter({ hasText: "Two new planks" });
  await row.getByRole("link", { name: "with Marta Ellingrud" }).click();
  await expect(page).toHaveURL(/#marta$/);
  const box = await row.boundingBox();
  // On its picture.
  await page.mouse.click((box?.x ?? 0) + (box?.width ?? 0) - 40, (box?.y ?? 0) + 80);
  await expect(page).toHaveURL(/#two-new-planks$/);
});

test("brings the chosen subject back after a reload", async ({ page }) => {
  await openPiece(page, show);
  await page.getByText("Workshop", { exact: true }).first().scrollIntoViewIfNeeded();
  await page.getByRole("radio", { name: /^Workshop/ }).check({ force: true });
  await expect(page).toHaveURL(/topic=workshop/);
  await page.reload();
  await expect(page.getByRole("radio", { name: /^Workshop/ })).toBeChecked();
  await expect(page.getByRole("link", { name: "Back in the water" })).toHaveCount(0);
});

test("takes a subject away again with Back", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  const all = await page.getByRole("listitem").count();
  await page.getByRole("radio", { name: /^Workshop/ }).check({ force: true });
  await expect(page).toHaveURL(/topic=workshop/);
  await page.goBack();
  await expect(page).not.toHaveURL(/topic=/);
  await expect(page.getByRole("listitem")).toHaveCount(all);
});

test("without scripts has every piece, and no subject that does nothing", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const all = await page.locator("time").count();
  const still = await withoutScripts(browser, page);
  await expect(still.locator("time")).toHaveCount(all);
  await expect(still.getByRole("radio").first()).toBeHidden();
  await still.context().close();
});
