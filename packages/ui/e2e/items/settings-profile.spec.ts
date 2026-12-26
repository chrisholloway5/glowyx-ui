import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-profile", show: "block" };

test("puts the card beside the fields where there is room, and below them where there is none", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  for (const width of [320, 600, 800, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const card = await page.getByRole("figure").boundingBox();
    const name = await page.getByLabel("Full name").boundingBox();
    if (!card || !name) throw new Error("Both should be there");
    const isBeside = card.x >= name.x + name.width;
    expect(isBeside, `at ${width} px`).toBe(width >= 800);
    if (!isBeside) expect(card.y).toBeGreaterThan(name.y + name.height);
  }
});

test("takes everything back, also a link that was removed, and the card follows", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show, { props: { save: "bar" } });
  const card = page.getByRole("figure");
  await page.getByLabel("Full name").fill("Mara Lind");
  await expect(card).toContainText("Mara Lind");
  await page.getByRole("button", { name: "Remove Link 1" }).click();
  await expect(card).not.toContainText("ada-berg.example");
  await page.evaluate(() => document.querySelector("form")?.reset());
  await expect(card).toContainText("Ada Berg");
  await expect(card).toContainText("ada-berg.example");
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Berg");
});

test("says whether a name is free without moving what follows more than a line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const field = page.getByLabel("Short name");
  await field.fill("priyanka");
  await expect(page.getByText("@priyanka is taken. Try another one.")).toBeVisible();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  // Save goes nowhere with it, and brings people back to it.
  await page.getByLabel("What you do").focus();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(field).toBeFocused();
  await field.fill("ada-berg");
  await expect(page.getByText(/^@ada-berg is free/)).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This is a sample: nothing was saved.").first()).toBeVisible();
});
