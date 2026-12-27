import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("recipients-field");
const everywhere = { tag: "@engines" };

const chips = (page: Page, line: string) =>
  page.locator(`[data-line=${line}] [data-slot=recipients-field-chip]`);

async function start(page: Page) {
  await open(page, "Lines");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}

test("moves a chip with the keys and keeps the focus on it", everywhere, async ({ page }) => {
  await start(page);
  await page.getByRole("combobox", { name: "To" }).click();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  const ana = page.getByRole("button", { name: /^Ana Silva/ });
  await expect(ana).toBeFocused();
  await page.keyboard.press("F2");
  await page.getByRole("menuitem", { name: "Move to Copy" }).press("Enter");
  await expect(chips(page, "cc")).toHaveCount(1);
  await expect(ana).toBeFocused();
});

test("drags a chip to another line", everywhere, async ({ page }) => {
  await start(page);
  await chips(page, "to")
    .first()
    .dragTo(page.locator("[data-line=cc] [data-slot=recipients-field-frame]"));
  await expect(chips(page, "cc")).toHaveCount(1);
});

test("keeps long addresses inside a screen of 320 px", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test(
  "keeps the focus in the field when the menu takes its chip away",
  everywhere,
  async ({ page }) => {
    await start(page);
    const to = page.getByRole("combobox", { name: "To" });
    await to.click();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const count = await chips(page, "to").count();
    await page.keyboard.press("F2");
    await page.getByRole("menuitem", { name: "Remove" }).press("Enter");
    await expect(chips(page, "to")).toHaveCount(count - 1);
    await expect(page.locator("[data-line=to] [data-chip-stop]:focus")).toHaveCount(1);
    await page.keyboard.press("F2");
    await page.getByRole("menuitem", { name: "Edit" }).press("Enter");
    await expect(to).toBeFocused();
    await expect(to).not.toHaveValue("");
  },
);

test(
  "unfolds a long line at a press, and folds it again on leaving",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await expect(chips(page, "to")).toHaveCount(20);
    await page.getByRole("button", { name: "and 10 more" }).click();
    await expect(chips(page, "to")).toHaveCount(30);
    await expect(page.getByRole("combobox", { name: "To" })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const far = page.getByRole("button", { name: /^person28@/ });
    await expect(far).toBeFocused();
    await page.keyboard.press("F2");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(far).toBeFocused();
    await page.getByRole("button", { name: "Save" }).focus();
    await expect(chips(page, "to")).toHaveCount(20);
  },
);

test("lets a press on Save through while a text becomes a chip", everywhere, async ({ page }) => {
  await open(page, "Many");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  const save = page.getByRole("button", { name: "Save" });
  await save.evaluate((button) => {
    button.addEventListener("click", () => {
      const form = button.closest("form") as HTMLFormElement;
      button.dataset.sent = `${new FormData(form).getAll("to").length}`;
    });
  });
  await page.getByRole("combobox", { name: "To" }).click();
  await page.keyboard.type("one.more@example.com");
  await save.click();
  await expect(save).toHaveAttribute("data-sent", "31");
});
