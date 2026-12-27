import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "merge-duplicates", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByRole("heading", { level: 3 }).first();

test("merging goes on to the next pair, whose title has the focus, and Undo brings it back", async ({
  page,
}) => {
  await openPiece(page, show);
  // The second half of a double press finds buttons that don't react. As one gesture, since two
  // presses of their own may be further apart than the moment the buttons wait.
  await button(page, "Merge").dblclick();
  await expect(title(page)).toHaveText("C-88 and C-301");
  await expect(title(page)).toBeFocused();
  await button(page, "Undo").click();
  await expect(title(page)).toHaveText("C-104 and C-230");
  await expect(title(page)).toBeFocused();
});

test("a mended name that is still being typed is sent by a press on Merge", async ({ page }) => {
  await openPiece(page, show);
  await button(page, "Edit Mended Name").click();
  await page.getByRole("textbox", { name: "Mended Name" }).fill("Holm Studio AB");
  // The press takes the focus from the field, which closes under it and moves what is below.
  await button(page, "Merge").click();
  await expect(title(page)).toHaveText("C-88 and C-301");
  await button(page, "Undo").click();
  await expect(title(page)).toHaveText("C-104 and C-230");
  await expect(page.getByText("Holm Studio AB").first()).toBeVisible();
});

test("on a narrow screen the fields stand under each other", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const long = "Aktiengesellschaftsversammlungsprotokoll".repeat(2);
  const record = (id: string, value: string) => ({
    id,
    label: id,
    createdAt: "2026-01-01",
    values: { name: value, phones: [value] },
    linked: [{ label: "orders", count: 2 }],
  });
  await openPiece(page, show, {
    props: {
      pairs: [{ id: "1", alike: [long], records: [record("A", long), record("B", `${long} Ltd`)] }],
    },
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThan(1);
});
