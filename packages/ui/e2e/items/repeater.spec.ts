import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("repeater");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const names = (page: Page) => page.getByRole("textbox", { name: "Name" });
const texts = (page: Page) =>
  names(page).evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't on the page.");
  return found;
};
/** Where the middle of it is, from the top. */
const middle = async (locator: Locator) => {
  const { y, height } = await box(locator);
  return y + height / 2;
};

test("what was typed and chosen stays with its item, whatever goes or comes back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Cards");
  const photo = page.locator("input[type=file]");
  await names(page).nth(1).fill("Bonnie");
  await photo
    .nth(1)
    .setInputFiles({ name: "bo.png", mimeType: "image/png", buffer: Buffer.from("") });
  await names(page).nth(2).fill("Cleopatra");
  await button(page, "Remove Person 2").click();
  // Also in Safari, which gives no focus to a button that was clicked.
  await expect(button(page, "Remove Person 2")).toBeFocused();
  expect(await texts(page)).toEqual(["Ada", "Cleopatra"]);
  await button(page, "Undo").click();
  await expect(names(page).nth(1)).toBeFocused();
  expect(await texts(page)).toEqual(["Ada", "Bonnie", "Cleopatra"]);
  expect(await photo.nth(1).evaluate((input: HTMLInputElement) => input.files?.[0]?.name)).toBe(
    "bo.png",
  );
});

test("a double click removes one item, and doesn't bring it back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Cards");
  await button(page, "Remove Person 1").dblclick();
  await expect(names(page)).toHaveCount(2);
  await expect(button(page, "Undo")).toBeVisible();
  expect(await texts(page)).toEqual(["Bo", "Cleo"]);
});

test("in a row the controls and the buttons stand on one line, whatever is above or below", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 600 });
  await open(page, "Rows");
  for (const [i, person] of ["Person 1", "Person 2", "Person 3"].entries()) {
    const name = await middle(names(page).nth(i));
    expect(await middle(page.locator("input[type=file]").nth(i))).toBeCloseTo(name, 0);
    expect(await middle(button(page, `Remove ${person}`))).toBeCloseTo(name, 0);
    expect(await middle(button(page, `Move ${person} up`))).toBeCloseTo(name, 0);
  }
  // Only the first shows its labels, the others have them for screen readers.
  const labels = page.locator("[data-slot=field-label]", { hasText: "Name" });
  expect((await box(labels.nth(0))).height).toBeGreaterThan(10);
  expect((await box(labels.nth(1))).height).toBeLessThan(2);
  const edges = await names(page).evaluateAll((inputs) =>
    inputs.map((input) => Math.round(input.getBoundingClientRect().width)),
  );
  expect(new Set(edges).size).toBe(1);
  // The labels go to the next when the first goes.
  await button(page, "Remove Person 1").click();
  expect((await box(labels.nth(1))).height).toBeGreaterThan(10);
});

test("a row is a card where its fields don't fit into a line", {
  tag: "@engines",
}, async ({ page }) => {
  const inALine = async () => {
    const name = await box(names(page).first());
    const photo = await box(page.locator("input[type=file]").first());
    return Math.abs(name.y - photo.y) < 1;
  };
  await open(page, "Rows");
  // 26rem for two fields.
  await page.setViewportSize({ width: 520, height: 600 });
  expect(await inALine()).toBe(true);
  await page.setViewportSize({ width: 400, height: 600 });
  expect(await inALine()).toBe(false);
  await expect(page.getByText("Person 2", { exact: true })).toBeVisible();
  // 36rem for three.
  await open(page, "ThreeColumns");
  await page.setViewportSize({ width: 520, height: 600 });
  expect(await inALine()).toBe(false);
  await page.setViewportSize({ width: 700, height: 600 });
  expect(await inALine()).toBe(true);
  // The box that measures is narrower than what stands in it. Nobody may see that.
  const { list, root } = await page.evaluate(() => ({
    list: document.querySelector("[data-slot=repeater-list]")?.getBoundingClientRect().width ?? 0,
    root: document.querySelector("[data-slot=repeater]")?.getBoundingClientRect().width ?? 0,
  }));
  expect(Math.abs(list - root)).toBeLessThan(0.5);
});

test("a handle drags an item, also past the place of a removed one", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 1000 });
  await open(page, "Cards");
  await names(page).first().fill("Adam");
  await button(page, "Remove Person 2").click();
  const from = await box(button(page, "Move Person 1"));
  const to = await box(button(page, "Move Person 2"));
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(from.x + 5, from.y + 40, { steps: 4 });
  await page.mouse.move(to.x + 5, to.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => texts(page)).toEqual(["Cleo", "Adam"]);
  await expect(button(page, "Undo")).toBeVisible();
});

test("a form gets names without gaps, and isn't held up by what was removed", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Sent");
  const tags = page.getByRole("textbox", { name: "Tag" });
  await tags.nth(1).fill("");
  await button(page, "Send").click();
  await expect(tags.nth(1)).toBeFocused();
  await expect(page.locator("output")).toBeEmpty();
  await button(page, "Remove Item 2").click();
  await button(page, "Send").click();
  await expect(page.locator("output")).toHaveText('{"tags[0]":"a","tags[1]":"c"}');
  await expect(button(page, "Undo")).toHaveCount(0);
});
