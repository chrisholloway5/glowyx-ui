import { expect, type Page, test } from "@playwright/test";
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

test("leaves the caret where somebody types capitals into the short name", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const field = page.getByLabel("Short name");
  await field.focus();
  await page.keyboard.press("Home");
  await page.keyboard.type("AB");
  await expect(field).toHaveValue("ABada");
  await expect(page.getByRole("figure")).toContainText("@abada");
  await page.keyboard.press("Tab");
  await expect(field).toHaveValue("abada");
});

/** A small picture in one colour, called as a phone calls each of its photos. */
async function choose(page: Page, colour: string) {
  const bytes = await page.evaluate(async (fill) => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
    pen.fillStyle = fill;
    pen.fillRect(0, 0, 64, 64);
    return canvas.toDataURL("image/png").split(",")[1] as string;
  }, colour);
  await page.locator("input[type=file]").setInputFiles({
    name: "image.png",
    mimeType: "image/png",
    buffer: Buffer.from(bytes, "base64"),
  });
  await page.getByRole("button", { name: "Use picture" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("saves a picture once, shows it on, and saves another of the same name", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const save = page.getByRole("button", { name: "Save" });
  const told = page.getByRole("region").locator("[data-slot=settings-panel-actions]");
  const picture = page.getByRole("figure").locator("img");
  await choose(page, "red");
  await expect(picture).toBeVisible();
  await save.click();
  await expect(told).toContainText("This is a sample");
  await expect(picture).toBeVisible();
  await save.click();
  await expect(told).toContainText("Nothing has changed");
  await choose(page, "blue");
  await save.click();
  await expect(told).toContainText("This is a sample");
});

test("fits a phone with large text", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openPiece(page, show);
  // A page round it keeps some room at its sides.
  await page.addStyleTag({ content: "html{font-size:200%}body{padding-inline:20px}" });
  const choose = await page.getByRole("button", { name: "Choose a picture" }).boundingBox();
  expect((choose?.x ?? 0) + (choose?.width ?? 999)).toBeLessThanOrEqual(300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
