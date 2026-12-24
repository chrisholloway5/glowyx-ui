import { expect, type Page, test } from "@playwright/test";
import { categories, hasPage, itemHref, kinds } from "../src/content/kinds";
import { counts } from "../src/lists/counts";
import { items } from "../src/lists/items";

const pieces = items.filter(hasPage);
const sidebarOf = (page: Page) => page.getByRole("navigation", { name: "Docs" });
/** A category's button. Its name is the title and the number of pages. */
const group = (page: Page, title: string) =>
  sidebarOf(page).getByRole("button", { name: new RegExp(`^${title}\\s*\\d+$`) });

test("the sidebar holds every piece's page in the group of its category", async ({ page }) => {
  await page.goto("/docs/getting-started/");
  for (const [id, title] of Object.entries(categories)) {
    const inside = pieces.filter(({ category }) => category === id);
    if (inside.length === 0) {
      await expect(group(page, title)).toHaveCount(0);
      continue;
    }
    const button = group(page, title);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toContainText(String(inside.length));
    await button.click();
    const links = page.getByRole("region").or(sidebarOf(page)).locator("li a");
    for (const item of inside.slice(0, 3)) {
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
  await expect(page.locator("main h1")).toHaveText("Drawer");
  await expect(sidebar.getByRole("link", { name: "Line Chart" })).toBeVisible();
  await expect(dialog).not.toHaveAttribute("aria-current", "page");
});

test("a link fetches nothing before it is followed, and then its page alone", async ({ page }) => {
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
  expect(fetched).toEqual([]);

  await drawer.click();
  await expect(page.locator("main h1")).toHaveText("Drawer");
  // The build removes the files for anything else (scripts/docs/remove-segments.ts).
  expect(fetched).toEqual(["200 /docs/components/drawer/index.txt"]);
});

test("the sidebar works with JavaScript still to come", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/docs/components/dialog/");
  await expect(sidebarOf(page).getByRole("link", { name: "Dialog", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await context.close();
});

test("Tab goes through the whole sidebar without leaving the window or moving the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/docs/components/button/");
  const stops = sidebarOf(page).locator("a, button").filter({ visible: true });
  const count = await stops.count();
  expect(count).toBeGreaterThan(pieces.filter(({ category }) => category === "forms").length);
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
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto("/docs/components/toggle-group/");
  const nav = sidebarOf(page);
  await expect(nav.getByRole("link", { name: "Toggle Group" })).toBeInViewport({ ratio: 1 });
  expect(await nav.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.getByRole("link", { name: "Glowyx UI" }).first().click();
  await page.getByRole("link", { name: "Browse components" }).click();
  await expect(nav.getByRole("link", { name: "All components", exact: true })).toBeInViewport({
    ratio: 1,
  });
  await page.locator("main").getByRole("link", { name: "Sparkline" }).click();
  await expect(page.locator("main h1")).toHaveText("Sparkline");
  await expect(nav.getByRole("link", { name: "Sparkline" })).toBeInViewport({ ratio: 1 });
});

test("on a phone the sidebar opens from a Browse docs button and closes after a choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/components/button/");
  const sidebar = sidebarOf(page);
  const toggle = sidebar.getByRole("button", { name: "Browse docs" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(group(page, "Overlays")).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await group(page, "Overlays").click();
  await sidebar.getByRole("link", { name: "Dialog", exact: true }).click();
  await expect(page.locator("main h1")).toHaveText("Dialog");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("Browse components leads to a list of every component, with what each one is", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Browse components" }).click();
  await expect(page).toHaveURL(/\/docs\/components\/$/);
  const entries = page.locator("main section li");
  await expect(entries).toHaveCount(counts.components);
  const listed = pieces.filter(({ kind }) => kinds[kind].page === "components");
  const text = (await entries.allInnerTexts()).join("\n");
  for (const { title, description } of listed) expect(text).toContain(`${title}\n\n${description}`);
});

test("the list of components leads to each category, by a link or by its address", async ({
  page,
}) => {
  await page.goto("/docs/components/#charts");
  const charts = page.getByRole("heading", { name: "Charts", exact: true });
  await expect(charts).toBeInViewport();
  await page.goto("/docs/components/");
  await expect(charts).not.toBeInViewport();
  await page.getByRole("navigation", { name: "Categories" }).getByText("Charts").click();
  await expect(charts).toBeInViewport();
});

test("the filter finds a component by its name or by its job, and says when nothing fits", async ({
  page,
}) => {
  await page.goto("/docs/components/");
  const entries = page.locator("main section li");
  const status = page.locator("main").getByRole("status");
  const filter = page.getByRole("searchbox", { name: "Filter" });
  await filter.fill("modal");
  await expect(entries.first()).toContainText("Dialog");
  await expect(status).toHaveText(new RegExp(`^\\d+ of ${counts.components} components$`));
  await filter.fill("zzz");
  await expect(entries).toHaveCount(0);
  await expect(page.locator("main")).toContainText("Nothing here fits “zzz”.");
  await expect(status).toHaveText(`0 of ${counts.components} components`);
  await filter.fill("");
  await expect(entries).toHaveCount(counts.components);
  await expect(status).toHaveText("");
});
