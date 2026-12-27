import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/stage-path.fixture");

test("at 320px it shows the neighbours, and all of them in a menu", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  const list = page.getByRole("list", { name: "Stages" });
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("button", { name: "7 stages" }).click();
  await page.getByRole("menuitem", { name: "Qualified" }).click();
  await expect(list.locator("[aria-current=step]")).toContainText("Qualified");
});

test("asks for what is missing, and Escape goes back to the button", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await render(page);
  const next = page.getByRole("button", { name: "Move to Offer" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Before Offer" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(next).toBeFocused();
});

test("at 320px a question asked from the menu has the focus, and gives it back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  const menu = page.getByRole("button", { name: "7 stages" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Offer" }).press("Enter");
  const question = page.getByRole("group", { name: "Before Offer" });
  await expect(question).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(question).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(question).toHaveCount(0);
  await expect(page.locator("[aria-current=step]")).toBeFocused();
});

test("at 320px the focus goes with a move, by the menu and by a neighbour", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  const here = page.locator("[aria-current=step]");
  await page.getByRole("button", { name: "Move to Qualified" }).press("Enter");
  await expect(here).toContainText("Qualified");
  await expect(here).toBeFocused();
  await expect(here).not.toHaveAttribute("aria-busy");
  await page.getByRole("button", { name: "7 stages" }).press("Enter");
  await page.getByRole("menuitem", { name: "New" }).press("Enter");
  await expect(here).toContainText("New");
  await expect(page.getByRole("menu")).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
});

test("a refused end keeps its reason, and the focus stays with it until it has ended", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  await page.getByRole("button", { name: "End as Lost" }).click();
  const question = page.getByRole("group", { name: "End as Lost" });
  const reason = question.getByRole("textbox", { name: "Reason" });
  await reason.fill("Too dear");
  await reason.press("Enter");
  await expect(page.getByText("Somebody else has it open.").first()).toBeVisible();
  await expect(reason).toHaveValue("Too dear");
  await expect(reason).toBeFocused();
  await question.getByRole("button", { name: "End as Lost" }).press("Enter");
  const outcome = page.locator("[data-slot=stage-path-ended]");
  await expect(outcome).toContainText("Too dear");
  await expect(outcome).toBeFocused();
  await expect(question).toHaveCount(0);
});
