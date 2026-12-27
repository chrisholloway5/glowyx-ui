import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("record-panel");

const row = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const beside = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const over = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next record" });
const box = async (target: Locator) => {
  const found = await target.boundingBox();
  if (!found) throw new Error("It isn't on the page.");
  return found;
};
const wide = { width: 1200, height: 700 };
const phone = { width: 320, height: 640 };

test("stands beside the table, which gives it the room", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize(wide);
  await open(page, "Page");
  const table = page.getByRole("table");
  const before = await box(table);
  await row(page, "Guest 1").click();
  const panel = beside(page, "Guest 1");
  await expect(title(page, "Guest 1")).toBeFocused();
  expect((await box(panel)).width).toBe(416);
  expect((await box(table)).width).toBe(before.width - 416);
  await expect(page.locator("tr[aria-current=true]")).toContainText("Guest 1");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(row(page, "Guest 1")).toBeFocused();
  expect((await box(table)).width).toBe(before.width);
});

test("goes on over the end of a page, and keeps the focus on the arrow", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize(wide);
  await open(page, "Page");
  await row(page, "Guest 2").click();
  await expect(page.getByText("2 of 7")).toBeVisible();
  await next(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("3 of 7", { exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(title(page, "Guest 4")).toBeVisible();
  await expect(next(page)).toBeFocused();
  // The table has turned its page.
  await expect(row(page, "Guest 4")).toBeVisible();
  await expect(row(page, "Guest 1")).toHaveCount(0);
  await expect(page.getByText("Guest 4, 4 of 7")).toBeAttached();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Enter");
  await expect(title(page, "Guest 7")).toBeVisible();
  // At the end it can't go on, and doesn't lose the focus.
  await expect(next(page)).toBeFocused();
  await expect(next(page)).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await expect(row(page, "Guest 7")).toBeFocused();
});

test("is a drawer over all of a phone", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize(phone);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Page");
  await row(page, "Guest 1").click();
  const panel = over(page, "Guest 1");
  await expect(title(page, "Guest 1")).toBeFocused();
  await expect.poll(() => box(panel)).toEqual({ x: 0, y: 0, ...phone });
  await next(page).click();
  await next(page).click();
  const long = page.getByRole("heading", { name: /^Friends of the Railway/ });
  await expect(over(page, "Guest 1")).toHaveCount(0);
  await expect(long).toBeVisible();
  // A long name has its line, and the buttons stay in reach.
  for (const part of [long, page.getByRole("button", { name: "Close" })]) {
    const { x, width } = await box(part);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
  }
  expect((await box(long)).width).toBeGreaterThan(90);
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    row(page, "Friends of the Railway between Oldenburg and Wilhelmshaven e.V."),
  ).toBeFocused();
});

test("says so when a search takes its row out of the list", async ({ page }) => {
  await page.setViewportSize(wide);
  await open(page, "Page");
  await row(page, "Guest 2").click();
  await page.getByRole("searchbox").fill("Bremen");
  const note = page.locator("[data-slot=record-panel-note]");
  await expect(note).toHaveText("This record isn't in the list as you see it now.");
  await expect(title(page, "Guest 2")).toBeVisible();
  // Escape in the search empties the search, or does nothing: it isn't in the panel.
  await page.keyboard.press("Escape");
  await expect(title(page, "Guest 2")).toBeVisible();
  await page.getByRole("searchbox").fill("Bremen");
  await next(page).click();
  await expect(title(page, "Guest 4")).toBeVisible();
  await expect(note).toHaveCount(0);
});

test("stays in view while the page scrolls, and scrolls by itself", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await open(page, "Tall");
  await row(page, "Guest 1").click();
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(async () => (await box(title(page, "Guest 1"))).y).toBeLessThan(60);
  const write = await box(page.getByRole("button", { name: "Write" }));
  expect(write.y + write.height).toBeLessThanOrEqual(700);
  const body = page.locator("[data-slot=record-panel-body]");
  expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  // The keyboard goes down in it from the link that has the focus.
  await page.getByRole("link", { name: "More about it" }).focus();
  await page.keyboard.press("PageDown");
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
});

test("keeps what was typed when the window gets narrower", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await open(page, "Edit");
  await row(page, "Guest 1").click();
  const field = page.getByRole("textbox", { name: "Town" });
  await field.fill("Faro");
  await page.setViewportSize({ width: 700, height: 700 });
  const panel = beside(page, "Guest 1");
  await expect.poll(async () => Math.round((await box(panel)).x)).toBe(700 - 416);
  await expect(field).toHaveValue("Faro");
  await expect(field).toBeFocused();
  await page.setViewportSize(phone);
  await expect.poll(async () => (await box(panel)).x).toBeGreaterThanOrEqual(48);
  await page.setViewportSize(wide);
  await expect(field).toHaveValue("Faro");
  await field.fill("Bremen");
});

test("asks before typed text is lost, whichever way it is left", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await open(page, "Edit");
  await row(page, "Guest 1").click();
  const field = page.getByRole("textbox", { name: "Town" });
  const question = page.getByRole("alertdialog", { name: "Leave without saving?" });
  await field.fill("Faro");
  for (const leave of [
    () => page.keyboard.press("Escape"),
    () => next(page).click(),
    () => page.getByRole("button", { name: "Close" }).click(),
    () => row(page, "Guest 2").click(),
  ]) {
    await field.focus();
    await leave();
    await expect(question).toBeVisible();
    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(question).toHaveCount(0);
    await expect(field).toHaveValue("Faro");
  }
  await next(page).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(title(page, "Guest 2")).toBeVisible();
  await expect(field).toHaveValue("Porto");
  // It isn't asked again: nothing has been typed into this one.
  await page.getByRole("button", { name: "Close" }).click();
  await expect(beside(page, "Guest 2")).toHaveCount(0);
  await expect(row(page, "Guest 2")).toBeFocused();

  // The focus was in the question when the panel went.
  await row(page, "Guest 1").click();
  await field.fill("Faro");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(beside(page, "Guest 1")).toHaveCount(0);
  await expect(question).toHaveCount(0);
  await expect(row(page, "Guest 1")).toBeFocused();

  // Another row, whose title gets the focus as it does without a question.
  await row(page, "Guest 1").click();
  await field.fill("Faro");
  await row(page, "Guest 2").click();
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(question).toHaveCount(0);
  await expect(title(page, "Guest 2")).toBeFocused();
});

test("asks on a phone too, and gives the focus back", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, "Edit");
  await row(page, "Guest 1").click();
  await page.getByRole("textbox", { name: "Town" }).fill("Faro");
  await page.keyboard.press("Escape");
  const question = page.getByRole("alertdialog", { name: "Leave without saving?" });
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(question).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Town" })).toHaveValue("Faro");
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(question).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row(page, "Guest 1")).toBeFocused();
});

test("opens from a menu, and closes when its row is deleted there", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await open(page, "Edit");
  const menu = (name: string) => page.getByRole("button", { name: `Actions for ${name}` });
  await menu("Guest 2").click();
  await page.getByRole("menuitem", { name: "Open" }).click();
  await expect(title(page, "Guest 2")).toBeFocused();
  await page.getByRole("button", { name: "Delete it" }).click();
  await expect(beside(page, "Guest 2")).toHaveCount(0);
  await expect(row(page, "Guest 2")).toHaveCount(0);
  // The row that has come up into its place.
  await expect(
    row(page, "Friends of the Railway between Oldenburg and Wilhelmshaven e.V."),
  ).toBeFocused();
  await row(page, "Guest 4").click();
  await menu("Guest 4").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(beside(page, "Guest 4")).toHaveCount(0);
  await expect(row(page, "Guest 4")).toHaveCount(0);
});

test("has an address, and Back closes it", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize(wide);
  await open(page, "Address");
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const query = () => new URL(page.url()).search;
  await expect(link("Guest 1")).toHaveAttribute("href", "?guest=1");
  // Anywhere on the row, and scrolled to the side as well.
  await page
    .locator("[data-slot=data-table] :is(div, table)")
    .first()
    .evaluate((el) => {
      let box: Element | null = el;
      while (box && box.scrollWidth <= box.clientWidth) box = box.parentElement;
      box?.scrollTo({ left: 300 });
    });
  await link("Guest 1").click();
  await expect(title(page, "Guest 1")).toBeFocused();
  expect(query()).toBe("?guest=1");
  await next(page).click();
  await expect.poll(query).toBe("?guest=2");
  await page.goBack();
  await expect(beside(page, "Guest 2")).toHaveCount(0);
  await expect.poll(query).toBe("");
  await page.goForward();
  await expect(title(page, "Guest 2")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(beside(page, "Guest 2")).toHaveCount(0);
  await expect.poll(query).toBe("");
  await expect(link("Guest 2")).toBeFocused();
});

test("Back asks once, and the focus is at the row after it", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await open(page, "AddressEdit");
  const query = () => new URL(page.url()).search;
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const field = page.getByRole("textbox", { name: "Town" });
  const question = page.getByRole("alertdialog", { name: "Leave without saving?" });
  await link("Guest 1").click();
  await field.fill("Faro");
  await page.evaluate(() => history.back());
  await expect(question).toBeVisible();
  // The record is still open, so its address stands there, and another Back asks nothing more.
  await expect.poll(query).toBe("?guest=1");
  await page.evaluate(() => history.back());
  await expect.poll(query).toBe("?guest=1");
  await expect(question).toHaveCount(1);
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(question).toHaveCount(0);
  await expect(field).toHaveValue("Faro");
  await page.evaluate(() => history.back());
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(beside(page, "Guest 1")).toHaveCount(0);
  await expect.poll(query).toBe("");
  await expect(link("Guest 1")).toBeFocused();
});

test("the page stays where it is while Back asks", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize(wide);
  await open(page, "AddressEdit");
  const top = () => page.evaluate(() => Math.round(window.scrollY));
  await page.getByRole("link", { name: "Guest 50", exact: true }).click();
  await page.getByRole("textbox", { name: "Town" }).fill("Faro");
  const before = await top();
  expect(before).toBeGreaterThan(500);
  await page.evaluate(() => history.back());
  await expect(page.getByRole("alertdialog", { name: "Leave without saving?" })).toBeVisible();
  await page.waitForTimeout(400);
  expect(Math.abs((await top()) - before)).toBeLessThan(5);
  // What is kept for the way back from another page holds for the record's entry as before.
  expect(await page.evaluate(() => history.scrollRestoration)).toBe("auto");
});

test("leaves the page where it is scrolled to", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize(wide);
  await open(page, "AddressEdit");
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const top = () => page.evaluate(() => Math.round(window.scrollY));
  const restoration = () => page.evaluate(() => history.scrollRestoration);
  for (const close of [
    () => page.getByRole("button", { name: "Close" }).click(),
    () => page.evaluate(() => history.back()),
  ]) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await link("Guest 1").click();
    await link("Guest 50").click();
    await expect(title(page, "Guest 50")).toBeFocused();
    const before = await top();
    expect(before).toBeGreaterThan(500);
    await close();
    await expect(beside(page, "Guest 50")).toHaveCount(0);
    await expect.poll(() => new URL(page.url()).search).toBe("");
    // On the way to another page and back the browser is to find its place as ever.
    await expect.poll(restoration).toBe("auto");
    expect(Math.abs((await top()) - before)).toBeLessThan(5);
  }
});

for (const [scene, dir, wider] of [
  ["Resizable", "ltr", "ArrowLeft"],
  ["Rtl", "rtl", "ArrowRight"],
] as const) {
  test(`gets wider by its edge, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, scene, { dir });
    await row(page, "Guest 1").click();
    const panel = beside(page, "Guest 1");
    const edge = page.getByRole("separator", { name: "Change width" });
    const first = await box(panel);
    // It stands at the end of the page: at the left when that is read from the right.
    expect(Math.round(dir === "ltr" ? first.x + first.width : first.x)).toBe(
      dir === "ltr" ? 1184 : 16,
    );
    await edge.focus();
    await page.keyboard.press(wider);
    await expect.poll(async () => (await box(panel)).width).toBeGreaterThan(first.width);
    const { width } = await box(panel);
    const handle = await box(edge);
    const x = handle.x + handle.width / 2;
    await page.mouse.move(x, 300);
    await page.mouse.down();
    await page.mouse.move(x + (dir === "ltr" ? -100 : 100), 300, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => Math.round((await box(panel)).width - width)).toBe(100);
    // However far it is dragged, the table keeps its 20rem.
    await edge.focus();
    await page.keyboard.press("End");
    await expect.poll(async () => Math.round((await box(panel)).width)).toBe(1200 - 32 - 320);
  });
}

test("shows the open row and the edge in forced colours", async ({ page }) => {
  await page.setViewportSize(wide);
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Resizable");
  await row(page, "Guest 1").click();
  expect(
    await page.locator("tr[aria-current=true]").evaluate((el) => getComputedStyle(el).outlineStyle),
  ).toBe("solid");
  expect(
    await beside(page, "Guest 1").evaluate((el) => getComputedStyle(el).borderInlineStartWidth),
  ).toBe("1px");
});
