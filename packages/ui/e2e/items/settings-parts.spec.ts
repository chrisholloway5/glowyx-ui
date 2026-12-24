import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("settings-parts");

test.use({ viewport: { width: 1280, height: 900 } });

const panel = (page: Page, name: string) => page.getByRole("region", { name }).first();

test("puts the header beside the rest by the panel's own width", async ({ page }) => {
  await open(page, "Aside");
  const own = panel(page, "How you plan");
  const parts = async () => {
    const boxes = ["header", "lock", "body"].map((part) =>
      own.locator(`[data-slot=settings-panel-${part}]`).boundingBox(),
    );
    return (await Promise.all(boxes)).map((box) => box ?? { x: 0, y: 0, width: 0, height: 0 });
  };
  const [header, lock, body] = await parts();
  expect(lock?.x).toBeGreaterThan((header?.x ?? 0) + (header?.width ?? 0));
  expect(lock?.y).toBe(header?.y);
  // The long description beside them doesn't push them apart.
  expect(body?.y).toBe((lock?.y ?? 0) + (lock?.height ?? 0) + 20);
  await page.setViewportSize({ width: 700, height: 900 });
  const [above, below] = await parts();
  expect(below?.x).toBe(above?.x);
  expect(below?.y).toBeGreaterThan(above?.y ?? 0);
});

test("follows a choice in a popup, and saves it", async ({ page }) => {
  await open(page, "Cards");
  const own = panel(page, "How you plan");
  await own.getByRole("combobox").click();
  await page.getByRole("option", { name: "Sunday" }).click();
  await expect(own).toHaveAttribute("data-state", "changed");
  await own.getByRole("button", { name: "Save" }).click();
  await expect(own.getByRole("button", { name: "Save" })).toHaveAttribute("aria-busy", "true");
  await expect(own).toHaveAttribute("data-state", "saved");
  await expect(own.getByRole("button", { name: "Save" })).toBeFocused();
  await expect(own.locator("[data-slot=settings-panel-actions]")).toContainText("Saved");
});

test("saves with Enter, and shows the trimmed name under the cursor", async ({ page }) => {
  await open(page, "Cards");
  const name = page.getByRole("textbox", { name: "Name" });
  await name.fill("  North Studio ");
  await name.press("Enter");
  await expect(panel(page, "Name of the workspace")).toHaveAttribute("data-state", "saved");
  await expect(name).toHaveValue("North Studio");
  await expect(name).toBeFocused();
});

test("writes what others saved into a list too, and keeps what was typed", async ({ page }) => {
  await open(page, "Shared");
  const mail = page.getByRole("textbox", { name: "Mail for questions" });
  await mail.fill("mine@example.com");
  await expect(panel(page, "How you plan")).toHaveAttribute("data-state", "changed");
  await page.getByRole("button", { name: "Somebody else saves" }).click();
  await expect(page.getByRole("combobox")).toHaveText("Sunday");
  await expect(mail).toHaveValue("mine@example.com");
  await page.getByRole("button", { name: "Show the new values" }).click();
  await expect(mail).toHaveValue("new@example.com");
  await expect(mail).toBeFocused();
  await expect(panel(page, "How you plan")).toHaveAttribute("data-state", "clean");
});

test("one bar saves three panels, and Discard puts every control back", async ({ page }) => {
  await open(page, "PageBar");
  const bar = page.getByRole("region", { name: "Unsaved changes" });
  await page.getByRole("textbox", { name: "Name" }).fill("North Studio ");
  await page.getByRole("switch").click();
  await page.getByRole("button", { name: "Increase" }).click();
  await expect(bar).toContainText("3 unsaved changes");
  await page.keyboard.press("Control+s");
  await expect(bar).toContainText("Saved");
  await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("North Studio");
  await expect(bar).toHaveCount(0);

  await page.getByRole("switch").click();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "Sunday" }).click();
  await page.getByRole("button", { name: "Increase" }).click();
  await expect(bar).toContainText("3 unsaved changes");
  await bar.getByRole("button", { name: "Discard" }).click();
  await expect(bar).toHaveCount(0);
  // Back to what was saved last, not to what the page came with.
  await expect(page.getByRole("switch")).not.toBeChecked();
  await expect(page.getByRole("combobox")).toHaveText("Monday");
  await expect(page.getByRole("textbox", { name: "How many people" })).toHaveValue("10");
});
