import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./use-tree.fixture.js";

const open = fixture("../items/use-tree.fixture");
const everywhere = { tag: "@engines" };

const row = (page: Page, name: string) => page.locator(`[role=treeitem][data-tree-row="${name}"]`);

test(
  "a press gives a row the focus, and the arrow closes its parent",
  everywhere,
  async ({ page }) => {
    await open(page);
    await row(page, "Berry").click({ position: { x: 24, y: 5 } });
    await expect(row(page, "Berry")).toBeFocused();
    await expect(row(page, "Berry")).toHaveAttribute("aria-selected", "true");
    await row(page, "fruit").locator("[aria-hidden]").click();
    await expect(row(page, "Berry")).toHaveCount(0);
    await expect(row(page, "fruit")).toBeFocused();
    await expect(row(page, "fruit")).toHaveAttribute("aria-selected", "false");
  },
);

test(
  "a deleted row hands the focus on, to the last one and to the parent",
  everywhere,
  async ({ page }) => {
    await open(page);
    await row(page, "Berry").focus();
    await page.getByRole("button", { name: "Delete Berry" }).focus();
    await page.keyboard.press("Enter");
    await expect(row(page, "Cherry")).toBeFocused();
    await page.getByRole("button", { name: "Delete Cherry" }).focus();
    await page.keyboard.press("Enter");
    await expect(row(page, "Apple")).toBeFocused();
    await page.getByRole("button", { name: "Delete Apple" }).focus();
    await page.keyboard.press("Enter");
    await expect(row(page, "fruit")).toBeFocused();
  },
);

test("keys reach rows of a long tree that aren't in the page yet", async ({ page }) => {
  await open(page);
  await row(page, "s0").focus();
  await page.keyboard.press("End");
  await expect(row(page, "s39")).toBeFocused();
  await expect(row(page, "s39")).toBeInViewport();
  await page.keyboard.press("Home");
  await expect(row(page, "s0")).toBeFocused();
  await expect(row(page, "s0")).toBeInViewport();
  await page.keyboard.type("shelf 25");
  await expect(row(page, "s25")).toBeFocused();
  // Scrolled out of view, it is still there for the next key.
  await page.locator("div:has(> [aria-label=Archive])").evaluate((box) => box.scrollTo(0, 0));
  await expect(row(page, "b0.3")).toBeInViewport();
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "s26")).toBeFocused();
  await expect(row(page, "s26")).toBeInViewport();
});

test("reveals a node of a long tree, with the focus on it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Go to box 30.20" }).click();
  await expect(row(page, "b30.20")).toBeFocused();
  await expect(row(page, "b30.20")).toBeInViewport();
});
