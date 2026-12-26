import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "form-create", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true }).first();
const whole = {
  title: "Strings by candlelight",
  kind: "concert",
  about: "Four players.",
  day: "2099-03-20",
  begins: "19:30",
  ends: null,
  hall: "mirror",
  tickets: [{ name: "All", price: "5.00", places: 60 }],
  audience: "everyone",
};
const empty = {
  ...whole,
  title: "",
  kind: null,
  day: null,
  begins: null,
  hall: null,
  tickets: [{ name: "", price: null, places: null }],
};

test("Create with gaps goes to the list of what is missing, whose links lead to the fields", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show, { props: { values: empty } });
  await button(page, "Create event").click();
  const summary = page.locator("[data-slot=error-summary]");
  await expect(summary).toBeFocused();
  await expect(summary).toBeInViewport();
  await expect(summary.getByRole("link")).toHaveCount(8);
  await summary.getByRole("link", { name: /Give the event a title/ }).click();
  await expect(box(page, "Title")).toBeFocused();
  await box(page, "Title").fill("Found it");
  await expect(summary.getByRole("link")).toHaveCount(7);
  await summary.getByRole("link", { name: /Choose a hall/ }).click();
  await expect(page.getByRole("combobox", { name: "Hall" })).toBeFocused();
});

test("too many tickets for the hall are said at the hall", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const tickets = [{ name: "All", price: "5.00", places: 130 }];
  await openPiece(page, show, { props: { values: { ...whole, tickets } } });
  await expect(page.getByText("130 of 60 places on sale")).toBeVisible();
  await button(page, "Create event").click();
  await expect(page.locator("[data-slot=error-summary]")).toContainText(
    "Mirror Room has 60 places, and 130 are on sale.",
  );
  await expect(page.getByRole("combobox", { name: "Hall" })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

test("the bar never covers the field that has the focus on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openPiece(page, show, { props: { values: whole } });
  const isCovered = () =>
    page.evaluate(() => {
      const [active, bar] = [
        document.activeElement,
        document.querySelector("[data-slot=form-actions]"),
      ];
      if (!active || !bar || active === document.body || bar.contains(active)) return null;
      const [at, over] = [active.getBoundingClientRect(), bar.getBoundingClientRect()];
      const y = at.top + at.height / 2;
      return y > over.top && y < over.bottom ? active.outerHTML.slice(0, 120) : null;
    });
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let step = 0; step < 24; step++) {
      await page.keyboard.press(key);
      await expect.poll(isCovered, { message: `${key}, step ${step}`, timeout: 1500 }).toBeNull();
    }
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("a picture is in the preview at once, and Create ends on a result that has the focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show, { props: { values: whole } });
  const preview = page.getByRole("region", { name: "Preview" });
  await expect(preview.locator("img")).toHaveCount(0);
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "Stage.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      ),
    });
  await expect(preview.locator("img")).toHaveJSProperty("naturalWidth", 1);
  await expect(page.getByText("Stage.png").first()).toBeVisible();
  await expect(async () => {
    await button(page, "Create event").click({ timeout: 1000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("is in the calendar", {
      timeout: 1500,
    });
  }).toPass();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("a draft on the device is offered and not filled in, and leaving asks", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 800 });
  await openPiece(page, show, { props: { values: whole, draftKey: "event-new" } });
  await box(page, "Title").fill("Half done");
  await expect
    .poll(() => page.evaluate(() => JSON.stringify({ ...localStorage }).includes("Half done")))
    .toBe(true);
  page.on("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await expect(page.getByText("“Half done” is still on this device.")).toBeVisible();
  await expect(box(page, "Title")).toHaveValue("Strings by candlelight");
  await button(page, "Go on with it").click();
  await expect(box(page, "Title")).toHaveValue("Half done");
});

test("below the width for both, the preview opens from its button", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await openPiece(page, show, { props: { values: whole } });
  await expect(page.getByRole("region", { name: "Preview" })).toBeHidden();
  await button(page, "Preview").click();
  const dialog = page.getByRole("dialog", { name: "Preview" });
  await expect(dialog).toContainText("Strings by candlelight");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button(page, "Preview")).toBeFocused();
});
