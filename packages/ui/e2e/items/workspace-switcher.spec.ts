import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("workspace-switcher");
test.use({ viewport: { width: 700, height: 600 } });

const button = (page: Page) => page.getByRole("combobox", { name: "Workspace" });
const panel = (page: Page) => page.getByRole("dialog", { name: "Workspace" });
const option = (page: Page, name: string | RegExp) =>
  page.getByRole("option", { name, exact: true });
const search = (page: Page) => page.getByPlaceholder("Search");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const middle = async (part: Locator) => {
  const { x, y, width, height } = await boxOf(part);
  return [x + width / 2, y + height / 2] as const;
};
const isUnseen = (part: Locator) =>
  part.evaluate((el) => {
    const { width, height } = (
      el.closest("[data-slot=combobox-search-row]") as Element
    ).getBoundingClientRect();
    return width <= 1 && height <= 1;
  });
/** Waits until the panel no longer moves. */
const atRest = (part: Locator) =>
  part.evaluate((el) => Promise.all(el.getAnimations().map((each) => each.finished)));

test("the keyboard switches, and the focus is on the new name", { tag: "@engines" }, async ({
  page,
}) => {
  const trigger = await open(page, "Plain");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(option(page, /Harbour/)).toHaveAttribute("data-highlighted", "");
  await expect(option(page, /Harbour/)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(option(page, /Lakeside/)).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText(/Lakeside Clinic/);
  // Escape changes nothing.
  await page.keyboard.press("ArrowDown");
  await expect(option(page, /Lakeside/)).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText(/Lakeside Clinic/);
});

test("a letter brings the search up, and nothing else on the page moves", {
  tag: "@engines",
}, async ({ page }) => {
  const trigger = await open(page, "Plain");
  const before = await boxOf(trigger);
  await trigger.click();
  await expect(search(page)).toBeFocused();
  expect(await isUnseen(search(page))).toBe(true);
  await page.keyboard.type("nig");
  await expect(option(page, /Harbour/)).toBeHidden();
  expect(await isUnseen(search(page))).toBe(false);
  await expect(search(page)).toHaveValue("nig");
  expect(await boxOf(trigger)).toEqual(before);
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText(/Night Shift/);
  await trigger.click();
  await expect(option(page, /Harbour/)).toBeVisible();
  expect(await isUnseen(search(page))).toBe(true);
});

test("Tab goes on to the action, whose dialog gives the focus back to the button", {
  tag: "@engines",
}, async ({ page }) => {
  const trigger = await open(page, "Plain");
  await trigger.click();
  await expect(search(page)).toBeFocused();
  const action = page.getByRole("button", { name: "New team" });
  // In a list of three the arrow key gets there too, from the current one on.
  await expect(option(page, /Harbour/)).toHaveAttribute("data-highlighted", "");
  for (const _ of [1, 2, 3]) await page.keyboard.press("ArrowDown");
  await expect(action).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(search(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(action).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeHidden();
  const dialog = page.getByRole("dialog", { name: "New team" });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("the panel opens without the phone's keyboard", { tag: "@engines" }, async ({ page }) => {
    const trigger = await open(page, "Many");
    await trigger.tap();
    await expect(panel(page)).toBeVisible();
    await atRest(panel(page));
    // A field with the focus would bring the keyboard up, over half of the list.
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("INPUT");
    await option(page, "Team 1").tap();
    await expect(panel(page)).toBeHidden();
    await expect(trigger).toHaveText(/Team 1\b/);
  });
});

test("folded, only the picture stays, named by a tooltip, and the panel opens beside it", {
  tag: "@engines",
}, async ({ page }) => {
  const trigger = await open(page, "Folding");
  const box = await boxOf(trigger);
  expect([box.width, box.height]).toEqual([36, 36]);
  await page.mouse.move(...(await middle(trigger)), { steps: 4 });
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Harbour Team");
  await trigger.click();
  await expect(page.locator("[data-slot=tooltip-content]")).toBeHidden();
  await expect(option(page, /Lakeside/)).toBeVisible();
  await atRest(panel(page));
  const beside = await boxOf(panel(page));
  expect(beside.x).toBeGreaterThan(box.right);
  expect(beside.width).toBeGreaterThanOrEqual(256);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  // Unfolded it is the same button, which keeps the focus.
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Fold" }).evaluate((el) => (el as HTMLElement).click());
  await expect(trigger).toBeFocused();
  await expect.poll(async () => (await boxOf(trigger)).width).toBe(240);
});

test("a link is followed by a click, by Enter and by letting the mouse go on it", {
  tag: "@engines",
}, async ({ page }) => {
  const trigger = await open(page, "Links");
  const chosen = (id: string) => expect(page.getByText(`Chosen: ${id}`)).toBeVisible();
  await trigger.click();
  await option(page, /Lakeside/).click();
  await expect(page).toHaveURL(/#lakeside$/);
  await chosen("lakeside");
  await expect(panel(page)).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(option(page, /Lakeside/)).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#night$/);
  await chosen("night");
  await expect(panel(page)).toBeHidden();

  await page.mouse.move(...(await middle(trigger)));
  await page.mouse.down();
  await expect(option(page, /Harbour/)).toBeVisible();
  await atRest(panel(page));
  await page.mouse.move(...(await middle(option(page, /Harbour/))), { steps: 6 });
  await expect(option(page, /Harbour/)).toHaveAttribute("data-highlighted", "");
  await page.mouse.up();
  await expect(page).toHaveURL(/#harbour$/);
  await chosen("harbour");
  await expect(panel(page)).toBeHidden();
});

test("a link opens in a new tab with the key for it, and this page stays", async ({
  page,
  context,
}) => {
  const trigger = await open(page, "Links");
  await trigger.click();
  const other = context.waitForEvent("page");
  await option(page, /Lakeside/).click({ modifiers: ["ControlOrMeta"] });
  await (await other).close();
  await expect(page.getByText("Chosen:")).toHaveText("Chosen:");
  await expect(trigger).toHaveText(/Harbour Team/);
  await expect(page).not.toHaveURL(/#/);
});

for (const width of [220, 280, 320]) {
  test(`a long name is cut in the button and whole in the panel, ${width} px wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 600 });
    const trigger = await open(page, "Many");
    const help = await boxOf(page.getByRole("button", { name: "Help" }));
    expect((await boxOf(trigger)).right).toBeLessThanOrEqual(help.x);
    expect(help.right).toBeLessThanOrEqual(width);
    await trigger.click();
    await expect(option(page, /^W+/)).toBeVisible();
    await atRest(panel(page));
    const { x, right } = await boxOf(panel(page));
    expect(x).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(width);
    const name = option(page, /^W+/).locator("[data-slot=workspace-switcher-item-name]");
    expect((await boxOf(name)).right).toBeLessThan(right);
    expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`names of both directions begin beside their picture, page ${dir}`, async ({ page }) => {
    const trigger = await open(page, "Many", { dir });
    await trigger.click();
    await expect(option(page, "Team 1")).toBeVisible();
    await atRest(panel(page));
    for (const row of [option(page, /الميناء/), option(page, "Team 1")]) {
      const picture = await boxOf(row.locator("[data-slot=avatar]"));
      const name = await boxOf(row.locator("[data-slot=workspace-switcher-item-name]"));
      const gap = dir === "ltr" ? name.x - picture.right : picture.x - name.right;
      expect(gap).toBeCloseTo(8, 0);
    }
  });
}

test("the skeleton and the plain text are as high as the button", async ({ page }) => {
  await open(page, "Sizes");
  const heights = await page
    .locator("[data-glowyx-workspace-switcher]")
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
  expect(heights).toEqual([36, 36, 36, 36, 48, 48, 48, 48, 56, 56, 56, 56]);
});

for (const width of [320, 700]) {
  test(`nothing jumps when the page comes to life and the teams arrive, ${width} px wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 600 });
    const box = await open(page, "Loading", { hydrate: 300 });
    const below = page.getByText("Below it");
    const before = await boxOf(below);
    await expect(box).toHaveAttribute("aria-busy", "true");
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    expect(await boxOf(below)).toEqual(before);
    await expect(button(page)).toHaveText(/Harbour Team/);
    expect(await boxOf(below)).toEqual(before);
  });
}
