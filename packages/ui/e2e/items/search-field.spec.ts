import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/search-field.fixture", "body{margin:0}");

test("the shortcut goes to the field that shows, and selects its text", async ({ page }) => {
  await openPage(page);
  const orders = page.getByRole("searchbox", { name: "Orders" });
  await page.keyboard.press("/");
  await expect(orders).toBeFocused();
  await page.keyboard.type("Tea/pot");
  await expect(orders).toHaveValue("Tea/pot");
});

test("nothing moves when it is filled, and the browser's own cross isn't there", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  for (const [name, height] of [
    ["Orders", 40],
    ["Narrow", 40],
  ] as const) {
    const input = page.getByRole("searchbox", { name });
    const frame = page.locator("[data-slot=search-field]", { has: input });
    await input.fill("");
    const empty = [await input.boundingBox(), await frame.boundingBox()];
    expect(empty[1]?.height).toBe(height);
    await input.fill("A teapot with a long name");
    expect([await input.boundingBox(), await frame.boundingBox()]).toEqual(empty);
    await expect(frame.getByRole("button")).toHaveCount(1);
    await expect(frame.locator("kbd")).toBeHidden();
    await frame.getByRole("button", { name: "Clear search" }).click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(frame.getByRole("button")).toHaveCount(0);
  }
});

test("Escape clears first, and closes the dialog around it only then", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Add a person" }).click();
  const people = page.getByRole("searchbox", { name: "People" });
  await people.fill("Ada");
  await page.keyboard.press("Escape");
  await expect(people).toHaveValue("");
  await expect(people).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("what is typed before the page wakes up stays, and is looked for", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const field = page.getByRole("searchbox", { name: "Late" });
  await field.pressSequentially("teapot");
  // Without a press, which would take the focus and the place in the text.
  await page
    .getByRole("button", { name: "Wake up" })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator("output")).toHaveText("teapot");
  await expect(field).toBeFocused();
  await page.keyboard.type("s");
  await expect(field).toHaveValue("teapots");
  await expect(page.locator("output")).toHaveText("teapots");
});
