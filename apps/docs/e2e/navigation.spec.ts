import { createRequire } from "node:module";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { allOf, categoryHeading, hasWords } from "../src/content/category-words";
import { categories, hasPage, isDrawn, itemHref } from "../src/content/kinds";
import { themeVersion } from "../src/generated/theme-version";
import { counts } from "../src/lists/counts";
import { items } from "../src/lists/items";

const listed = items.filter(hasPage).filter((item) => isDrawn(item) || item.kind === "hook");
/** Each category with something in it, as the sidebar has them. */
const groups = Object.entries(categories).flatMap(([id, title]) => {
  const pieces = listed.filter(({ category }) => category === id);
  return hasWords(id) && pieces.length > 0 ? [{ id, title, pieces }] : [];
});

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
/** Each fault that axe finds, with where it is. */
async function axeProblems(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: typeof import("axe-core") };
    const { violations } = await axe.run();
    return violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`));
  });
}

const sidebarOf = (page: Page) => page.getByRole("navigation", { name: "Docs" });
/** A category's button. Its name is the title and the number of pieces. */
const group = (page: Page, title: string) =>
  sidebarOf(page).getByRole("button", { name: new RegExp(`^${title}\\s*\\d+$`) });
const heading = (page: Page) => page.locator("main h1").first();
const tiles = (page: Page) => page.locator("main [data-piece]").filter({ visible: true });
const status = (page: Page) => page.locator("main").getByRole("status");
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function withoutScript(browser: Browser, path: string, look: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(path);
  await look(page);
  await context.close();
}

test("the sidebar has a group for each category, which begins with the page of all its pieces", async ({
  page,
}) => {
  await page.goto("/docs/getting-started/", { waitUntil: "networkidle" });
  for (const { id, title, pieces } of groups) {
    const button = group(page, title);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toContainText(String(pieces.length));
    await button.click();
    const links = sidebarOf(page).locator("[data-slot=collapsible-body] li a");
    const all = links.filter({ hasText: allOf(id, pieces.length) });
    await expect(all).toHaveAttribute(
      "href",
      id === "hooks" ? "/docs/hooks/" : `/docs/categories/${id}/`,
    );
    for (const item of pieces.slice(0, 3)) {
      await expect(links.and(page.locator(`[href="${itemHref(item)}"]`))).toHaveText(item.title);
    }
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  }
});

test("the sidebar opens the group you are in and marks the page", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  const sidebar = sidebarOf(page);
  const dialog = sidebar.getByRole("link", { name: "Dialog", exact: true });
  await expect(dialog).toHaveAttribute("aria-current", "page");
  await expect(group(page, "Overlays")).toHaveAttribute("aria-expanded", "true");
  await expect(sidebar.getByRole("button", { expanded: true })).toHaveCount(1);

  // A group stays as somebody left it when they go to a page elsewhere.
  await group(page, "Charts").click();
  await sidebar.getByRole("link", { name: "Drawer", exact: true }).click();
  await expect(heading(page)).toHaveText("Drawer");
  await expect(sidebar.getByRole("link", { name: "Line Chart", exact: true })).toBeVisible();
  await expect(dialog).not.toHaveAttribute("aria-current", "page");
});

test("a link fetches nothing before it is followed, and then its page alone", async ({ page }) => {
  // The page itself fetches the data that it wakes up with (scripts/docs/data-once.ts).
  const own = "200 /docs/components/dialog/index.txt";
  const fetched: string[] = [];
  page.on("response", (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.endsWith(".txt")) fetched.push(`${response.status()} ${pathname}`);
  });
  await page.goto("/docs/components/dialog/");
  const drawer = sidebarOf(page).getByRole("link", { name: "Drawer", exact: true });
  await drawer.hover();
  await drawer.focus();
  await page.waitForLoadState("networkidle");
  expect(fetched).toEqual([own]);

  await drawer.click();
  await expect(heading(page)).toHaveText("Drawer");
  // The build removes the files for anything else (scripts/docs/remove-segments.ts).
  expect(fetched).toEqual([own, "200 /docs/components/drawer/index.txt"]);
});

test("a page holds its words and fetches its data once, also when somebody comes back to it", async ({
  page,
  request,
}) => {
  const path = "/docs/components/dialog/";
  const html = await (await request.get(path)).text();
  expect(html).not.toContain("__next_f.push");
  expect(html).toContain('<h1 class="');

  let loads = 0;
  const wrong: string[] = [];
  page.on("load", () => loads++);
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
  await page.goto(path);
  await sidebarOf(page).getByRole("link", { name: "Drawer", exact: true }).click();
  await expect(heading(page)).toHaveText("Drawer");
  await page.goBack();
  await expect(heading(page)).toHaveText("Dialog");
  await page.goForward();
  await expect(heading(page)).toHaveText("Drawer");
  // None of these loaded a whole page, and nothing was drawn anew because two copies differ.
  expect(loads).toBe(1);

  await page.reload();
  await group(page, "Charts").click();
  await expect(group(page, "Charts")).toHaveAttribute("aria-expanded", "true");
  await page.goBack();
  await expect(heading(page)).toHaveText("Dialog");
  expect(wrong).toEqual([]);
});

test("a page without its data stays to read, and its links work", async ({ page }) => {
  await page.route("**/docs/components/dialog/index.txt?*", (route) => route.abort());
  await page.goto("/docs/components/dialog/");
  await expect(heading(page)).toHaveText("Dialog");
  await sidebarOf(page).getByRole("link", { name: "Drawer", exact: true }).click();
  await expect(heading(page)).toHaveText("Drawer");
  await expect(group(page, "Overlays")).toHaveAttribute("aria-expanded", "true");
});

test("Tab goes through the whole sidebar without leaving the window or moving the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/docs/components/button/");
  const stops = sidebarOf(page).locator("a, button").filter({ visible: true });
  const count = await stops.count();
  expect(count).toBeGreaterThan(listed.filter(({ category }) => category === "forms").length);
  await stops.first().focus();
  const lost: string[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i > 0) await page.keyboard.press("Tab");
    await expect(stops.nth(i)).toBeFocused();
    const { name, seen } = await stops.nth(i).evaluate((stop) => {
      const { top, bottom } = stop.getBoundingClientRect();
      const header = document.querySelector("body > header") as HTMLElement;
      const inside = top >= header.getBoundingClientRect().bottom && bottom <= innerHeight;
      return { name: stop.textContent, seen: inside && scrollY === 0 };
    });
    if (!seen) lost.push(name);
  }
  expect(lost).toEqual([]);
});

test("the sidebar opens at the page you are on, however far down its list", async ({ page }) => {
  // So low that the group's own links don't all fit.
  await page.setViewportSize({ width: 1280, height: 430 });
  await page.goto("/docs/components/toggle-group/");
  const nav = sidebarOf(page);
  await expect(nav.getByRole("link", { name: "Toggle Group", exact: true })).toBeInViewport({
    ratio: 1,
  });
  expect(await nav.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Components" })
    .click();
  await expect(nav.getByRole("link", { name: /^All components/ })).toBeInViewport({ ratio: 1 });
  // From a page whose group is closed: last in its group, among many, and far down the list.
  for (const name of ["Toggle Group", "Tabs", "Sparkline"]) {
    await page.goto("/docs/components/");
    await page.locator("main").getByRole("link", { name, exact: true }).first().click();
    await expect(heading(page)).toHaveText(name);
    await expect(nav.getByRole("link", { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
});

test("the header says which part of the site you are in", async ({ page }) => {
  const here = page.getByRole("navigation", { name: "Main" }).locator("[aria-current=true]");
  for (const [path, title] of [
    ["/docs/components/dialog/", "Components"],
    ["/docs/categories/charts/", "Components"],
    ["/docs/templates/", "Templates"],
    ["/docs/blocks/", "Templates"],
    ["/docs/fonts/", "Themes"],
    ["/docs/getting-started/", "Guides"],
  ] as const) {
    await page.goto(path);
    await expect(here).toHaveText([title]);
  }
  await page.goto("/");
  await expect(here).toHaveCount(0);
});

test("the focus goes along to the next page, and back to the link that led away", async ({
  page,
}) => {
  await page.goto("/docs/categories/overlays/");
  await page.locator("main").getByRole("link", { name: "Drawer", exact: true }).press("Enter");
  await expect(heading(page)).toHaveText("Drawer");
  await expect(page.locator("#content")).toBeFocused();
  // Tab goes on in the page, not in the header again.
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("main") !== null)).toBe(true);
  await page.goBack();
  await expect(heading(page)).toContainText("overlays");
  await expect(
    page.locator("main").getByRole("link", { name: "Drawer", exact: true }),
  ).toBeFocused();
});

test.describe("in a small window", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the menu opens at the page you are on, and leads to another with the focus in it", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog/");
    const button = page.getByRole("button", { name: "Menu" });
    await button.click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    const current = menu.getByRole("link", { name: "Dialog", exact: true });
    await expect(current).toBeFocused();
    await expect(current).toBeInViewport({ ratio: 1 });
    await menu.getByRole("link", { name: "Drawer", exact: true }).click();
    await expect(heading(page)).toHaveText("Drawer");
    await expect(menu).toBeHidden();
    await expect(page.locator("#content")).toBeFocused();
    // It opens where you are now.
    await button.click();
    await expect(menu.getByRole("link", { name: "Drawer", exact: true })).toBeFocused();
  });

  test("Escape closes the menu and gives the focus back to its button", async ({ page }) => {
    await page.goto("/docs/components/");
    const button = page.getByRole("button", { name: "Menu" });
    await button.press("Enter");
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu).toBeVisible();
    // What the header has no room for.
    await expect(menu.getByRole("link", { name: "GitHub" })).toBeAttached();
    await expect(menu.getByRole("button", { name: "Wireframe" })).toBeAttached();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("a menu that can't be fetched leads to the list of components", async ({ page }) => {
    await page.goto("/docs/components/dialog/");
    await page.waitForLoadState("networkidle");
    await page.route(/\.js(\?|$)/, (route) => route.abort());
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/$/);
  });
});

test("the menu comes from the other side in right-to-left text", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/components/");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect.poll(async () => (await menu.boundingBox())?.x).toBe(0);
});

test("all components: the first of each category as pictures, and then every one by its name", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Components" })
    .click();
  await expect(page).toHaveURL(/\/docs\/components\/$/);
  for (const { id, pieces } of groups.filter(({ id }) => id !== "hooks")) {
    const section = page.locator(`section[aria-labelledby="${id}"]`);
    await expect(section.locator("[data-piece]")).toHaveCount(Math.min(8, pieces.length));
    await expect(section.getByRole("link", { name: allOf(id, pieces.length) })).toHaveAttribute(
      "href",
      `/docs/categories/${id}/`,
    );
  }
  await expect(page.locator(".piece-index a")).toHaveCount(counts.components);
});

test("the list of components leads to each category, by a link or by its address", async ({
  page,
}) => {
  const strip = page.getByRole("navigation", { name: "Categories" });
  const charts = page.getByRole("heading", { name: "Charts", exact: true });
  const bar = page.locator(".filter-bar");
  const clear = async () => {
    await expect(charts).toBeInViewport();
    const [top, under] = [await charts.boundingBox(), await bar.boundingBox()];
    expect(top?.y).toBeGreaterThanOrEqual((under?.y ?? 0) + (under?.height ?? 0));
  };
  await page.goto("/docs/components/#charts");
  await clear();
  await page.goto("/docs/components/");
  await expect(charts).not.toBeInViewport();
  await strip.getByRole("link", { name: /^Charts/ }).click();
  await clear();
  await expect(strip.getByRole("link", { name: /^Charts/ })).toHaveAttribute(
    "aria-current",
    "location",
  );
});

test("the filter finds a component by its name or by its job, and says when nothing fits", async ({
  page,
}) => {
  await page.goto("/docs/components/");
  const filter = page.getByRole("searchbox", { name: "Filter by name or job" });
  await filter.fill("modal");
  await expect(tiles(page).first()).toContainText("Dialog");
  await expect(status(page)).toHaveText(new RegExp(`^\\d+ of ${counts.components} components$`));
  await expect(page).toHaveURL(/\?q=modal$/);
  // Whoever goes on and comes back finds what they had.
  await tiles(page).first().getByRole("link").click();
  await expect(heading(page)).toHaveText("Dialog");
  await page.goBack();
  await expect(filter).toHaveValue("modal");
  await expect(tiles(page).first()).toContainText("Dialog");

  await filter.fill("zzz");
  await expect(tiles(page)).toHaveCount(0);
  await expect(page.locator("main")).toContainText("Nothing here fits “zzz”.");
  await expect(status(page)).toHaveText(`0 of ${counts.components} components`);
  await filter.fill("");
  await expect(page.getByRole("heading", { name: "Charts", exact: true })).toBeVisible();
  await expect(status(page)).toHaveText("");
});

test("a small window has the categories in a select", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/components/");
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Charts" }).click();
  await expect(page).toHaveURL(/\?category=charts$/);
  const all = counts.categories.charts;
  await expect(tiles(page)).toHaveCount(Math.min(48, all));
  while ((await tiles(page).count()) < all) {
    await page.getByRole("button", { name: /^Show \d+ more of/ }).click();
  }
  await expect(tiles(page)).toHaveCount(all);
});

test("a list whose names can't be fetched says so, and tries again", async ({ page }) => {
  await page.route("**/search/components.json", (route) => route.abort());
  await page.goto("/docs/components/?q=dialog");
  const main = page.locator("main");
  await expect(main.getByRole("button", { name: /again/ })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Charts", exact: true })).toBeAttached();
  await page.unroute("**/search/components.json");
  await main.getByRole("button", { name: /again/ }).click();
  await expect(tiles(page).first()).toContainText("Dialog");
});

test("a category's page shows all of its pieces, and its filter hides what doesn't fit", async ({
  page,
}) => {
  const forms = groups.find(({ id }) => id === "forms");
  if (!forms) throw new Error("No forms");
  await page.goto("/docs/categories/forms/");
  await expect(heading(page)).toHaveText(categoryHeading("forms", forms.pieces.length));
  await expect(tiles(page)).toHaveCount(forms.pieces.length);
  await page.getByRole("searchbox", { name: "Filter form components" }).fill("checkbox");
  await expect(tiles(page).first()).toContainText("Checkbox");
  const count = await tiles(page).count();
  expect(count).toBeLessThan(forms.pieces.length);
  await expect(status(page)).toHaveText(`${count} of ${forms.pieces.length}`);
});

test("an effect plays over its picture while it is pointed at, or its link has the focus", async ({
  page,
}) => {
  await page.goto("/docs/categories/background-effects/");
  const scene = page.locator("main [data-scene]");
  const aurora = tiles(page).filter({ hasText: "Aurora" });
  await aurora.hover();
  await expect(scene).toHaveAttribute("data-scene", "aurora");
  const [over, under] = [await scene.boundingBox(), await aurora.locator(".plate").boundingBox()];
  expect(Math.abs((over?.width ?? 0) - (under?.width ?? 0))).toBeLessThanOrEqual(3);
  await heading(page).hover();
  await expect(scene).toHaveCount(0);

  await aurora.getByRole("link").focus();
  await page.keyboard.press("Tab");
  await expect(scene).toHaveAttribute("data-scene", "beams");
  // The scene is a picture: the whole tile still leads to the page.
  await aurora.click({ position: { x: 100, y: 60 } });
  await expect(heading(page)).toHaveText("Aurora");
});

for (const path of ["/docs/components/", "/docs/categories/forms/", "/docs/hooks/"]) {
  test(`${path} passes axe by day and by night, and with the menu open`, async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      expect(await axeProblems(page)).toEqual([]);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    expect(await axeProblems(page)).toEqual([]);
  });

  test(`${path} fits a window of 320 px, with text of twice the size too, and either way round`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const dir of ["ltr", "rtl"]) {
      await page.goto(path);
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      expect(await sideways(page), dir).toBeLessThanOrEqual(0);
      await page.addStyleTag({ content: "html { font-size: 200% }" });
      expect(await sideways(page), `${dir}, large text`).toBeLessThanOrEqual(0);
    }
  });
}

test("a title keeps its words whole on a phone, with text of twice the size too", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/docs/components/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const lines = await heading(page).evaluate((title) => {
    const text = title.firstChild as Text;
    const range = document.createRange();
    range.setStart(text, text.data.indexOf("components"));
    range.setEnd(text, text.length);
    return range.getClientRects().length;
  });
  expect(lines).toBe(1);
});

test("the list of components has a landmark for each category, and none for each letter", async ({
  page,
}) => {
  await page.goto("/docs/components/");
  await expect(page.locator("main").getByRole("region")).toHaveCount(
    groups.filter(({ id }) => id !== "hooks").length + 1,
  );
});

test("in large text the line under the open door stays with its word", async ({ page }) => {
  await page.goto("/docs/components/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  // Where the header takes two lines, its foot is behind the search.
  const door = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Components" });
  await expect
    .poll(() => door.evaluate((el) => Number.parseFloat(getComputedStyle(el, "::after").bottom)))
    .toBeGreaterThanOrEqual(0);
});

test("the links to a page's sections take one line from a tablet on", async ({ page }) => {
  // It has the sections that every page has. More of them may take a second line.
  await page.goto("/docs/components/separator/");
  const nav = page.getByRole("navigation", { name: "On this page" });
  expect((await nav.boundingBox())?.height).toBeLessThan(40);
});

test("without script every page is a link away, and nothing is there that would do nothing", async ({
  browser,
}) => {
  await withoutScript(browser, "/docs/components/dialog/", async (page) => {
    const sidebar = sidebarOf(page);
    await expect(sidebar.getByRole("link", { name: "Dialog", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    for (const { id } of groups) {
      const path = id === "hooks" ? "/docs/hooks/" : `/docs/categories/${id}/`;
      await expect(sidebar.locator(`a[href="${path}"]`).first(), path).toBeVisible();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const main = page.getByRole("navigation", { name: "Main" });
    await expect(main).toBeVisible();
    // No button opens the list of pages there, so it stands on the page, below its content.
    await expect(sidebar.getByRole("link", { name: "Dialog", exact: true })).toBeVisible();
    // One line of links, and the site's name clear of the window's edge.
    expect((await main.boundingBox())?.height).toBeLessThan(48);
    const name = page.locator("body > header a").first();
    expect((await name.boundingBox())?.y).toBeGreaterThanOrEqual(12);
    for (const name of ["Menu", "Wireframe"])
      await expect(page.getByRole("button", { name })).toHaveCount(0);
  });
  await withoutScript(browser, "/docs/components/", async (page) => {
    await expect(page.locator(".piece-index a")).toHaveCount(counts.components);
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Categories" })).toBeVisible();
  });
});

test("forced colours still show where you are", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/docs/components/dialog/");
  await expect(sidebarOf(page).getByRole("link", { name: "Dialog", exact: true })).toHaveCSS(
    "text-decoration-line",
    "underline",
  );
  // What waits for a theme of the visitor's draws nothing meanwhile.
  await expect(page.locator("body > header div[tabindex='-1']").first()).toHaveCSS(
    "outline-style",
    "none",
  );
});

test("on paper a page has its content, without the ways to others", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  await page.emulateMedia({ media: "print" });
  await expect(heading(page)).toBeVisible();
  await expect(sidebarOf(page)).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
});

test("the header stays one line high, also in a theme of the visitor's", async ({ page }) => {
  const oneLine = async (path: string, worn: boolean) => {
    for (const width of [320, 640, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      if (worn && width >= 640) await expect(page.locator("body > header a[title]")).toBeVisible();
      if (worn && path !== "/")
        await expect(page.locator("main")).toContainText("The pictures show our own theme");
      const height = await page.locator("body > header").evaluate((el) => el.clientHeight);
      expect(height, `${path}, ${width} px wide`).toBeLessThanOrEqual(64);
    }
  };
  // The header of the home page has a control more.
  for (const path of ["/", "/docs/components/"]) await oneLine(path, false);
  // Of this version, or the site makes it anew and finds that nobody can.
  await page.addInitScript((v) => {
    const worn = (id: string, title: string) =>
      JSON.stringify({ id, title, css: "html:root{--x:1}", v });
    localStorage.setItem("glowyx-custom-theme", worn("custom:c=a", "A theme with a long name"));
    localStorage.setItem("glowyx-custom-fonts", worn("font-onest", "Onest and Lora"));
  }, themeVersion);
  for (const path of ["/", "/docs/components/"]) await oneLine(path, true);
});
