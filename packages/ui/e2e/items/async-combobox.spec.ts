import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("async-combobox");
const everywhere = { tag: "@engines" };

const field = (page: Page) => page.getByRole("combobox", { name: "Invoice" });
const options = (page: Page) => page.getByRole("option");
const list = (page: Page) => page.getByRole("listbox");
const popup = (page: Page) => page.locator("[data-slot$=content]:has([data-slot$=footer])");
const retry = (page: Page) => page.getByRole("button", { name: "Try again" });
const chosen = (page: Page) =>
  page
    .getByTestId("form")
    .evaluate((form: HTMLFormElement) => new FormData(form).getAll("invoice"));
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** The popup has faded in: from then on it has its place and its size. */
async function drawn(page: Page) {
  const moves = (element: Element) =>
    element.matches("[data-starting-style]") || element.getAnimations().length > 0;
  await expect(popup(page)).toBeVisible();
  await expect.poll(() => popup(page).evaluate(moves)).toBe(false);
}

interface ServerOptions {
  total?: number;
  size?: number;
  /** Whether the answers wait for `next()`. */
  held?: boolean;
  /** How many requests are refused before the first good answer. */
  refused?: number;
}

/** Invoices by the page. "Invoice 1" fits 1 and 10 to 19, and so on. */
async function server(
  page: Page,
  { total = 60, size = 20, held = false, refused = 0 }: ServerOptions = {},
) {
  const all = Array.from({ length: total }, (_, at) => ({
    id: `${at + 1}`,
    title: `Invoice ${at + 1}`,
  }));
  const asked: string[] = [];
  const waiting: (() => void)[] = [];
  let failures = refused;
  let holds = held;
  await page.route("**/invoice/*", async (route) => {
    const id = route.request().url().split("/").at(-1);
    if (holds) await new Promise<void>((resolve) => waiting.push(resolve));
    await route.fulfill({ json: { id, title: `Invoice ${id}` } });
  });
  await page.route("**/invoices?*", async (route) => {
    const { searchParams } = new URL(route.request().url());
    const query = searchParams.get("query") ?? "";
    const from = Number(searchParams.get("cursor") ?? 0);
    asked.push(`${query}@${from}`);
    if (holds) await new Promise<void>((resolve) => waiting.push(resolve));
    if (failures > 0) {
      failures -= 1;
      // The page may have given the request up meanwhile.
      await route.fulfill({ body: "refused" }).catch(() => {});
      return;
    }
    const found = all.filter(({ title }) => title.toLowerCase().includes(query.toLowerCase()));
    const items = found.slice(from, from + size);
    const cursor = from + size < found.length ? `${from + size}` : null;
    await route.fulfill({ json: { items, cursor } }).catch(() => {});
  });
  return {
    asked,
    /** Lets the oldest answer go that is held back. */
    next: async () => {
      await expect.poll(() => waiting.length).toBeGreaterThan(0);
      waiting.shift()?.();
    },
    /** Lets all of them go, and those that come later. */
    free: () => {
      holds = false;
      for (const answer of waiting.splice(0)) answer();
    },
  };
}

test(
  "a search and Enter choose the first result, which the form submits",
  everywhere,
  async ({ page }) => {
    await server(page);
    await open(page, "Single");
    await field(page).click();
    await expect(options(page).first()).toHaveText("Invoice 1");
    await field(page).pressSequentially("ice 42");
    await expect(options(page)).toHaveText(["Invoice 42"]);
    await expect(options(page)).toHaveAttribute("data-highlighted");
    await page.keyboard.press("Enter");
    await expect(list(page)).toHaveCount(0);
    await expect(field(page)).toHaveValue("Invoice 42");
    expect(await chosen(page)).toEqual(["42"]);

    // Opened again, it shows the first page and not what fits the name in the field.
    await page.keyboard.press("ArrowDown");
    await expect(options(page).first()).toHaveText("Invoice 1");
  },
);

test("scrolling brings page after page until the last one", everywhere, async ({ page }) => {
  const { asked } = await server(page);
  await open(page, "Single");
  await field(page).click();
  await expect(options(page)).toHaveCount(20);
  await drawn(page);
  // Nothing more is asked for as long as nobody scrolls.
  expect(asked).toEqual(["@0"]);
  const height = (await box(popup(page))).height;

  const down = () => list(page).evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await down();
  await expect(options(page)).toHaveCount(40);
  await expect(page.getByText("Showing 40")).toBeVisible();
  expect((await box(popup(page))).height).toBe(height);
  await down();
  await expect(options(page)).toHaveCount(60);
  await expect(page.getByText(/^Showing/)).toHaveCount(0);
  expect(asked).toEqual(["@0", "@20", "@40"]);
});

test(
  "pages that don't fill the list are followed by the next ones",
  everywhere,
  async ({ page }) => {
    const { asked } = await server(page, { size: 2 });
    await open(page, "Single");
    await field(page).click();
    await expect
      .poll(() => list(page).evaluate((element) => element.scrollHeight > element.clientHeight))
      .toBe(true);
    await expect(page.getByText(/^Showing/)).toBeVisible();
    // As many as it takes, and not all thirty.
    expect(asked.length).toBeGreaterThan(3);
    expect(asked.length).toBeLessThan(15);
  },
);

test(
  "the arrow keys wait at the last option until the next page is there",
  everywhere,
  async ({ page }) => {
    const { next } = await server(page, { size: 5, total: 10, held: true });
    await open(page, "Single");
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await next();
    await expect(options(page)).toHaveCount(5);
    for (let step = 0; step < 8; step += 1) await page.keyboard.press("ArrowDown");
    const highlighted = page.locator("[role=option][data-highlighted]");
    await expect(highlighted).toHaveText("Invoice 5");
    await expect(page.getByText("Loading more").first()).toBeVisible();
    await next();
    await expect(options(page)).toHaveCount(10);
    await expect(highlighted).toHaveText("Invoice 5");
    await page.keyboard.press("ArrowDown");
    await expect(highlighted).toHaveText("Invoice 6");
  },
);

test("the old options stay in their place while a search runs", everywhere, async ({ page }) => {
  const { next, free } = await server(page, { held: true });
  await open(page, "Single");
  await field(page).click();
  await next();
  await expect(options(page)).toHaveCount(20);
  await drawn(page);
  const places = () => Promise.all([popup(page), options(page).nth(2)].map(box));
  const before = await places();
  await field(page).pressSequentially("ice 3");
  await expect(page.locator("[data-slot=async-combobox-line]")).toBeVisible();
  expect(await places()).toEqual(before);
  // Enter takes nothing that belongs to the text before.
  await page.keyboard.press("Enter");
  await expect(options(page)).toHaveCount(20);
  // A slow keyboard has asked for more than one text by now.
  free();
  await expect(options(page)).toHaveCount(11);
  await expect(page.locator("[data-slot=async-combobox-line]")).toHaveCount(0);
  await expect(field(page)).toHaveValue("ice 3");
});

test(
  "Tab goes to the button that tries again, back, and on to the next field",
  everywhere,
  async ({ page }) => {
    await server(page, { refused: 3 });
    await open(page, "Single");
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(retry(page)).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(retry(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(field(page)).toBeFocused();
    await expect(retry(page)).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(retry(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("after")).toBeFocused();
    await expect(popup(page)).toHaveCount(0);

    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(retry(page)).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(popup(page)).toHaveCount(0);
    await expect(field(page)).toBeFocused();

    // The next answer is good, so the field has the focus and the options are there.
    await page.keyboard.press("ArrowDown");
    await expect(retry(page)).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(options(page)).toHaveCount(20);
    await expect(field(page)).toBeFocused();
  },
);

test("a press on that button leaves the focus in the field", everywhere, async ({ page }) => {
  await server(page, { refused: 1 });
  await open(page, "Single");
  await field(page).click();
  await retry(page).click();
  await expect(options(page)).toHaveCount(20);
  await expect(field(page)).toBeFocused();
});

for (const [scene, width] of [
  ["Single", 320],
  ["Single", 1000],
  ["Several", 320],
  ["Preselected", 320],
  ["SeveralPreselected", 320],
  ["SeveralPreselected", 1000],
] as const) {
  test(
    `${scene}: nothing jumps when the page wakes up and the names come, ${width}px`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await server(page);
      await open(page, scene, { hydrate: "never" });
      const frame = page.locator("[data-slot=field]");
      const places = () => Promise.all([frame, page.getByTestId("after")].map(box));
      const before = await places();
      await page.addScriptTag({ url: `${page.url()}.js` });
      await awake(page);
      if (scene === "Preselected") await expect(field(page)).toHaveValue("Invoice 42");
      if (scene === "SeveralPreselected")
        await expect(page.getByText("Invoice 43", { exact: true })).toBeVisible();
      expect(await places()).toEqual(before);
    },
  );
}

test(
  "a form gets every chosen one, and the names stay when the search changes",
  everywhere,
  async ({ page }) => {
    await server(page);
    await open(page, "Several");
    expect(await chosen(page)).toEqual(["7", "8"]);
    await field(page).click();
    // What is chosen stands first, though the first page has it further down.
    await expect(options(page).first()).toHaveText("Invoice 7");
    await expect(options(page)).toHaveCount(20);
    await field(page).pressSequentially("ice 55");
    await expect(options(page)).toHaveText(["Invoice 55"]);
    await options(page).click();
    expect(await chosen(page)).toEqual(["7", "8", "55"]);
    await field(page).fill("ice 12");
    await expect(options(page)).toHaveText(["Invoice 12"]);
    await expect(
      page.locator("[data-slot=field]").getByText("Invoice 55", { exact: true }),
    ).toBeVisible();
  },
);

test("Escape closes the empty list first and the dialog after it", everywhere, async ({ page }) => {
  await server(page);
  await open(page, "InDialog");
  await field(page).click();
  await field(page).pressSequentially("nothing");
  await expect(page.getByText("No results").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`with text at 200 % the message keeps whole words, ${dir}`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await server(page, { refused: 1 });
    await open(page, "Single", { dir });
    await page.addStyleTag({ content: "html{font-size:200%}" });
    await field(page).click();
    await drawn(page);
    await expect(retry(page)).toBeVisible();
    const [text, button, around] = await Promise.all(
      [page.locator("[data-slot=async-combobox-message]"), retry(page), popup(page)].map(box),
    );
    // Two lines at the most, with the button below them.
    expect(text?.height).toBeLessThan(90);
    expect(button?.y).toBeGreaterThanOrEqual((text?.y ?? 0) + (text?.height ?? 0) - 10);
    expect(button?.x).toBeGreaterThanOrEqual(around?.x ?? 0);
    expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual(
      (around?.x ?? 0) + (around?.width ?? 0),
    );
  });
}

test("the line stands still for people who want less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { next } = await server(page, { held: true });
  await open(page, "Single");
  await field(page).click();
  await next();
  await expect(options(page)).toHaveCount(20);
  await field(page).pressSequentially("4");
  const light = page.locator("[data-slot=async-combobox-line-light]");
  await expect(light).toBeVisible();
  expect(await light.evaluate((element) => element.getAnimations().length)).toBe(0);
  expect((await box(light)).width).toBeGreaterThan(300);
});
