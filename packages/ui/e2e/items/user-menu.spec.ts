import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("user-menu");
const everywhere = { tag: "@engines" };

const button = (page: Page, name: string | RegExp = /^Account/) =>
  page.getByRole("button", { name });
const menu = (page: Page) => page.getByRole("menu");
const entry = (page: Page, name: string) => page.getByRole("menuitem", { name });
const theme = (page: Page, name: string) => page.getByRole("menuitemradio", { name });
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** The menu has faded in: from then on it has its place and its size. */
async function drawn(page: Page) {
  const moves = (element: Element) =>
    element.matches("[data-starting-style]") || element.getAnimations().length > 0;
  await expect(menu(page)).toBeVisible();
  await expect.poll(() => menu(page).evaluate(moves)).toBe(false);
}

async function openMenu(page: Page) {
  await button(page).click();
  await drawn(page);
}

/** Answers the order to sign out when the test says so, and counts how often it came. */
async function server(page: Page, ...answers: string[]) {
  let answer = () => {};
  const allowed = new Promise<void>((resolve) => {
    answer = resolve;
  });
  const calls: string[] = [];
  await page.route("**/sign-out", async (route) => {
    calls.push(route.request().method());
    await allowed;
    await route.fulfill({ body: answers.shift() ?? "" });
  });
  return { calls, answer: () => answer() };
}

for (const [scene, width] of [
  ["Late", 320],
  ["Late", 1000],
  ["LateRow", 320],
] as const) {
  test(
    `${scene}: nothing jumps when the page wakes up and knows who it is, ${width}px`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await open(page, scene, { hydrate: "never" });
      await expect(button(page)).toBeDisabled();
      const places = () =>
        Promise.all([button(page), page.getByTestId("header"), page.getByTestId("below")].map(box));
      const before = await places();

      await page.addScriptTag({ url: `${page.url()}.js` });
      await awake(page);
      await expect(button(page, /Ada Berg/)).toBeEnabled();
      expect(await places()).toEqual(before);
    },
  );
}

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `the keys go down through all entries and sideways through the themes, ${dir}`,
    everywhere,
    async ({ page }) => {
      const [forward, back] =
        dir === "ltr" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
      await open(page, "Plain", { dir });
      await expect(button(page)).toHaveAccessibleName(/^Account: Ada Berg ?, Online$/);
      await button(page).focus();
      await page.keyboard.press("Enter");
      await expect(entry(page, "Profile")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(theme(page, "Light")).toBeFocused();
      await page.keyboard.press(forward);
      await expect(theme(page, "Dark")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(theme(page, "Dark")).toBeChecked();
      await expect(theme(page, "Light")).not.toBeChecked();
      await page.keyboard.press(back);
      await page.keyboard.press(back);
      await expect(theme(page, "System")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(entry(page, "Help")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(menu(page)).toHaveCount(0);
      await expect(button(page)).toBeFocused();
    },
  );
}

test("a new theme leaves the menu where it is", async ({ page }) => {
  await open(page, "Plain");
  await openMenu(page);
  const before = await box(menu(page));
  await theme(page, "Dark").click();
  await expect(theme(page, "Dark")).toBeChecked();
  await theme(page, "System").click();
  await expect(theme(page, "System")).toBeChecked();
  expect(await box(menu(page))).toEqual(before);
});

test(
  "signing out is sent once, and gives the focus back when it is done",
  everywhere,
  async ({ page }) => {
    const { calls, answer } = await server(page);
    await open(page, "Plain");
    await openMenu(page);
    const before = await box(menu(page));
    await entry(page, "Sign out").click();
    await expect(entry(page, "Signing out")).toHaveAttribute("aria-busy", "true");
    // Longer words and a spinner in place of the icon: the menu keeps its size.
    expect(await box(menu(page))).toEqual(before);
    // By force, because it says itself that it is out of use.
    await entry(page, "Signing out").click({ force: true });
    await page.keyboard.press("Enter");
    answer();
    await expect(menu(page)).toHaveCount(0);
    await expect(button(page)).toBeFocused();
    expect(calls).toEqual(["POST"]);
  },
);

test("a refused order can be given again", async ({ page }) => {
  const { calls, answer } = await server(page, "refused");
  await open(page, "Plain");
  await openMenu(page);
  await entry(page, "Sign out").click();
  await expect(entry(page, "Signing out")).toBeVisible();
  answer();
  await expect(entry(page, "Sign out")).toBeFocused();
  await expect(entry(page, "Sign out")).not.toHaveAttribute("aria-busy");
  await page.keyboard.press("Enter");
  await expect(menu(page)).toHaveCount(0);
  expect(calls).toEqual(["POST", "POST"]);
});

test("the button that takes the menu's place can take the focus", everywhere, async ({ page }) => {
  const { answer } = await server(page);
  await open(page, "Leaving");
  await openMenu(page);
  await entry(page, "Sign out").click();
  answer();
  await expect(menu(page)).toHaveCount(0);
  await expect(button(page, "Sign in")).toBeFocused();
  // Nothing of the menu locks the page any more.
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/#home$/);
});

test("folds to its picture with the sidebar, and the menu keeps to the window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await open(page, "InSidebar");
  await expect(button(page)).toHaveAccessibleName("Account: Ada Berg ada.berg@example.com");
  const row = await box(button(page));
  await openMenu(page);
  const wide = await box(menu(page));
  // There is no room below the last row of a page.
  expect(wide.y + wide.height).toBeLessThanOrEqual(row.y);
  expect(wide.x).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  await expect(button(page)).toHaveAccessibleName("Account: Ada Berg");
  await expect.poll(async () => (await box(button(page))).width).toBe(36);
  // The rows come back while the pointer rests on them, so by the keys.
  await button(page).focus();
  await page.keyboard.press("Enter");
  await drawn(page);
  const folded = await box(menu(page));
  expect(folded.x).toBeGreaterThanOrEqual(0);
  expect(folded.width).toBeGreaterThanOrEqual(240);
});

test(
  "opens upwards over the drawer of a phone, which stays open meanwhile",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 640 });
    await open(page, "InSidebar");
    const drawer = page.getByRole("dialog");
    await page.getByRole("button", { name: "Toggle sidebar" }).click();
    await expect(drawer).toBeVisible();
    await openMenu(page);
    const [row, above] = [
      await box(button(page).or(page.locator("[data-slot=user-menu-trigger]")).first()),
      await box(menu(page)),
    ];
    expect(above.y + above.height).toBeLessThanOrEqual(row.y);
    expect(above.x).toBeGreaterThanOrEqual(0);
    expect(above.x + above.width).toBeLessThanOrEqual(375);
    await theme(page, "Dark").click();
    await expect(theme(page, "Dark")).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(menu(page)).toHaveCount(0);
    await expect(drawer).toBeVisible();
    await expect(button(page)).toBeFocused();
  },
);

test("what has no room is cut, and never the end of an address", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Long");
  const rows = await page.locator("[data-slot=user-menu-trigger]").all();
  expect(rows).toHaveLength(2);
  for (const row of rows) {
    expect((await box(row)).width).toBeLessThanOrEqual(204);
    // Nothing sticks out of the button.
    expect(await row.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  const address = rows[0]?.locator("[data-slot=user-menu-email]") as Locator;
  await expect(address).toHaveAttribute("title", /@accounts\.example\.com$/);

  await rows[0]?.click();
  await expect(menu(page)).toBeVisible();
  // In the menu the name is written out, over as many lines as it takes.
  const name = page.locator("[data-slot=user-menu-header] [data-slot=user-menu-name]");
  expect((await box(name)).height).toBeGreaterThanOrEqual(40);
  const list = await box(menu(page));
  expect(list.x + list.width).toBeLessThanOrEqual(320);
  expect(await menu(page).evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
    true,
  );
});

test("a plan that has no room beside the name goes below it", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Plans");
  const lines = page.locator("[data-slot=user-menu-header] [data-slot=user-menu-lines]");
  const badge = page.locator("[data-slot=user-menu-header] [data-slot=badge]");

  await page.getByRole("button", { name: /^Pro/ }).click();
  await drawn(page);
  await expect(badge).toHaveText("Pro");
  expect((await box(badge)).x).toBeGreaterThanOrEqual((await box(lines)).x + 104);
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);

  await page.getByRole("button", { name: /^Enterprise/ }).click();
  await drawn(page);
  await expect(badge).toHaveText("Enterprise plan");
  const above = await box(lines);
  expect((await box(badge)).y).toBeGreaterThanOrEqual(above.y + above.height);
  // The whole address has room then.
  const address = page.locator("[data-slot=user-menu-header] [data-slot=user-menu-email]");
  expect(await address.innerText()).toBe("theo@example.com");
});
