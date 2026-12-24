import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/conversation-list.fixture");

const row = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const actions = (page: Page, name: string) =>
  page.getByRole("button", { name: `Options for ${name}` });
const choose = async (page: Page, name: string, entry: string) => {
  await row(page, name).hover();
  await actions(page, name).click();
  await page.getByRole("menuitem", { name: entry }).click();
};

test("renaming from the menu begins with the whole title marked and ends on the row", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await choose(page, "Garden", "Rename");
  const field = page.getByRole("textbox", { name: "New title for Garden" });
  await expect(field).toBeFocused();
  await expect(page.getByRole("menu")).toHaveCount(0);
  // The menu has closed, and the focus hasn't followed it.
  await expect(field).toBeFocused();
  await page.keyboard.type("Spring");
  await expect(field).toHaveValue("Spring");
  await page.keyboard.press("Enter");
  await expect(row(page, "Spring")).toBeFocused();

  await choose(page, "Spring", "Rename");
  await page.keyboard.type("Autumn");
  await page.getByText("Today").click();
  await expect(row(page, "Autumn")).toBeVisible();
});

test("the focus goes to the next row after deleting, also when a dialog asks", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await choose(page, "Bread", "Delete");
  await expect(page.getByRole("link").first()).toBeFocused();
  await choose(page, "Garden", "Ask first");
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(row(page, "Roof")).toBeFocused();
  await expect(row(page, "Garden")).toHaveCount(0);
  await choose(page, "Roof", "Ask first");
  await page.getByRole("button", { name: "Keep" }).click();
  await expect(row(page, "Roof")).toBeVisible();
});

test("the menu's button shows for the pointer and for Tab, and the title stays where it is", async ({
  page,
}) => {
  await open(page);
  const button = actions(page, "Garden");
  await expect(button).toHaveCSS("opacity", "0");
  const title = page.locator("[data-slot=conversation-list-title]", { hasText: "lease" });
  const width = (await title.boundingBox())?.width;
  await row(page, "Garden").hover();
  await expect(button).toHaveCSS("opacity", "1");
  await title.hover();
  expect((await title.boundingBox())?.width).toBe(width);
  await expect(button).toHaveCSS("opacity", "0");
  await row(page, "Garden").focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("opacity", "1");
});

test("a title that doesn't fit fades at its end and has a tooltip", async ({ page }) => {
  await open(page);
  const long = page.locator("[data-slot=conversation-list-title]", { hasText: "lease" });
  await expect(long).toHaveAttribute("title", /before we sign it$/);
  await expect(long).toHaveCSS("mask-image", /to right|90deg/);
  const short = page.locator("[data-slot=conversation-list-title]", { hasText: "Garden" });
  await expect(short).not.toHaveAttribute("title");
  await expect(short).toHaveCSS("mask-image", "none");
});

test("titles stand at the start of a page that runs from right to left", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const right = async (name: string) => {
    const box = await page.getByText(name, { exact: true }).boundingBox();
    return Math.round((box?.x ?? 0) + (box?.width ?? 0));
  };
  const heading = await page.getByRole("heading", { name: "Today" }).boundingBox();
  expect((heading?.x ?? 0) + (heading?.width ?? 0) - 12).toBeCloseTo(await right("Garden"), 0);
});

test("Escape in the field leaves a dialog around the list open", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "In a dialog" }).click();
  await choose(page, "Garden", "Rename");
  await page.keyboard.type("Spring");
  await page.keyboard.press("Escape");
  await expect(row(page, "Garden")).toBeFocused();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("older chats come as one scrolls to the end", async ({ page }) => {
  await open(page);
  const older = page.getByRole("navigation", { name: "Older chats" });
  await expect(older.getByRole("link")).toHaveCount(20);
  await row(page, "Chat 19").scrollIntoViewIfNeeded();
  await expect.poll(() => older.getByRole("link").count()).toBeGreaterThan(20);
});
