import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import type Axe from "axe-core";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";

const axeFile = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

const button = (page: Page) => page.getByRole("button", { name: "Search", exact: true });
const field = (page: Page) => page.getByRole("combobox", { name: "Search the docs" });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Search the docs" });
const chosen = (page: Page) => page.getByRole("option", { selected: true });

/** Opens a page and its search. The button has its listener once the shortcut answers. */
async function openSearch(page: Page, path = "/docs/components/button/") {
  await page.goto(path);
  await expect(async () => {
    if (!(await dialog(page).isVisible())) await button(page).click({ timeout: 1000 });
    await expect(field(page)).toBeFocused({ timeout: 3000 });
  }).toPass();
}

test("fetches nothing before it is opened, and then finds a page by another name", async ({
  page,
}) => {
  const files: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/search/")) files.push(pathname);
  });
  await page.goto("/docs/components/button/");
  await button(page).hover();
  await page.waitForLoadState("networkidle");
  expect(files).toEqual([]);

  // As people do it: the shortcut, the word and Enter in one go.
  await page.keyboard.press("Control+k");
  await page.keyboard.type("modal");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/components\/dialog\/$/);
  await expect(page.locator("main h1")).toHaveText("Dialog");
  await expect(dialog(page)).toBeHidden();
  expect(files).toContain("/search/components.json");
  expect(new Set(files).size).toBe(files.length);
});

test("a prop leads to the table it is in, clear of the header", async ({ page }) => {
  await openSearch(page);
  await page.keyboard.type("dialog showclose");
  const row = page.getByRole("option", { name: /Dialog › Props showCloseButton on DialogContent/ });
  await expect(row).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/components\/dialog\/#props$/);
  const heading = page.getByRole("heading", { name: "Props", exact: true });
  await expect(heading).toBeInViewport();
  const header = await page.locator("header").first().boundingBox();
  const place = await heading.boundingBox();
  expect(place?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
});

test("a result on the same page moves the focus to its place", async ({ page }) => {
  await openSearch(page);
  await page.keyboard.type("button props");
  await expect(chosen(page)).toHaveAttribute("href", "/docs/components/button/#props");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/#props$/);
  await expect(page.locator("#props")).toBeFocused();
});

test("the arrow keys move, and Ctrl opens a tab and leaves search open", async ({
  page,
  context,
}) => {
  await openSearch(page);
  await page.keyboard.type("dialog");
  await expect(chosen(page)).toHaveText(/^Dialog/);
  await page.keyboard.press("ArrowDown");
  const second = await chosen(page).getAttribute("href");
  expect(second).not.toBe("/docs/components/dialog/");
  await page.keyboard.press("ArrowUp");

  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    chosen(page).click({ modifiers: ["Control"] }),
  ]);
  await expect(tab).toHaveURL(/\/docs\/components\/dialog\/$/);
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("dialog");
});

withClipboard(
  "Ctrl+C copies the command that installs what the row stands for",
  async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => localStorage.setItem("glowyx-packages", "pnpm"));
    const copied = () => page.evaluate(() => navigator.clipboard.readText());
    await openSearch(page);
    await page.keyboard.type("modal");
    await expect(chosen(page)).toHaveAttribute("href", "/docs/components/dialog/");
    await page.keyboard.press("Control+c");
    // First what is said, which is gone after two seconds.
    await expect(
      dialog(page).getByRole("status").filter({ hasText: "Copied: pnpm" }),
    ).toBeAttached();
    await expect.poll(copied).toMatch(/^pnpm dlx shadcn@latest add https:.*\/r\/dialog\.json$/);
    await expect(field(page)).toBeFocused();

    // With the mouse, from the row it points at.
    await page.getByRole("option", { name: /^Alert Dialog/ }).hover();
    await dialog(page).getByText("Copy install command").click();
    await expect.poll(copied).toMatch(/alert-dialog\.json$/);
    await expect(field(page)).toBeFocused();

    // What is marked is what they want.
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+c");
    await expect.poll(copied).toBe("modal");
  },
);

test("Escape closes, clears and returns the focus", async ({ page }) => {
  await openSearch(page);
  await page.keyboard.type("dialog");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(button(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Close search" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeHidden();
});

test("asked for again while it still closes, it starts anew and takes the words", async ({
  page,
}) => {
  await openSearch(page);
  await page.keyboard.type("modal");
  await expect(chosen(page)).toHaveAttribute("href", "/docs/components/dialog/");
  // In one go, so that the second press comes in the middle of the closing.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("tabs");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("tabs");
  await expect(chosen(page)).toHaveAttribute("href", "/docs/components/tabs/");
});

test("before typing it offers the ways in and words to try", async ({ page }) => {
  await openSearch(page);
  const ways = page.getByRole("group", { name: "Browse" }).getByRole("option");
  await expect(ways.first()).toHaveText(/^Components.*\d$/);
  await page.getByRole("option", { name: "modal" }).click();
  await expect(field(page)).toHaveValue("modal");
  await expect(field(page)).toBeFocused();
  await expect(chosen(page)).toHaveAttribute("href", "/docs/components/dialog/");
});

test("what isn't there gets an answer", async ({ page }) => {
  await openSearch(page);
  await page.keyboard.type("button onclick");
  await page.getByRole("link", { name: "Go to Button’s props" }).waitFor();

  const long = "x".repeat(300);
  await field(page).fill(long);
  await expect(page.getByText(`Nothing matches “${long}”.`)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "See all components" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/docs\/components\/$/);
});

test("says so when the lists can't be fetched, and tries again", async ({ page }) => {
  let broken = true;
  await page.route("**/search/*.json", (route) => (broken ? route.abort() : route.continue()));
  await openSearch(page);
  await expect(page.getByText("The list of pages couldn’t load.")).toBeVisible();
  // The ways in need no list.
  await expect(page.getByRole("option", { name: /^Components/ })).toBeVisible();
  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await field(page).fill("modal");
  await expect(chosen(page)).toHaveAttribute("href", "/docs/components/dialog/");
});

test("says so when its code can't be fetched, and offers to load the page again", async ({
  page,
}) => {
  await page.goto("/docs/components/button/");
  // What says it is fetched too, once the page works.
  await expect(page.locator("[data-slot=toast-viewport]")).toBeAttached();
  await page.route("**/_next/**", (route) => route.abort());
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("heading", { name: "Search couldn’t load" })).toBeVisible();
  await expect(button(page)).toBeEnabled();
  await page.unroute("**/_next/**");
  await Promise.all([
    page.waitForEvent("load"),
    page.getByRole("button", { name: "Reload" }).click(),
  ]);
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(field(page)).toBeFocused({ timeout: 3000 });
  }).toPass();
});

for (const [name, setUp] of Object.entries({
  "at 320 px": async () => {},
  "at 320 px with text at 200%": async (page: Page) => {
    await page.addStyleTag({ content: "html { font-size: 200% }" });
  },
  "at 320 px from right to left": async (page: Page) => {
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
  },
})) {
  test(`fits ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openSearch(page);
    await setUp(page);
    for (const words of ["", "dialog", "calendar", "y".repeat(300)]) {
      await field(page).fill(words);
      if (words) await expect(page.getByRole("option", { name: /^Components/ })).toBeHidden();
      const wide = await dialog(page).evaluate((box) => ({
        inside: box.scrollWidth - box.clientWidth,
        over: Math.max(0, box.getBoundingClientRect().right - innerWidth),
        rows: [...box.querySelectorAll<HTMLElement>("[role=option]")].filter(
          (row) => row.scrollWidth > row.clientWidth + 1,
        ).length,
      }));
      expect(wide, words.slice(0, 20)).toEqual({ inside: 0, over: 0, rows: 0 });
    }
  });
}

for (const look of ["light", "dark", "wireframe"]) {
  test(`axe finds nothing in it: ${look}`, async ({ page }) => {
    await page.addInitScript((look) => {
      localStorage.setItem("glowyx-theme", look === "dark" ? "dark" : "light");
      localStorage.setItem("glowyx-wireframe", look === "wireframe" ? "on" : "off");
    }, look);
    await openSearch(page);
    await page.addScriptTag({ path: axeFile });
    for (const words of ["", "dialog", "calendar", "xyzzy"]) {
      await field(page).fill(words);
      if (words) await expect(page.getByRole("option", { name: /^Components/ })).toBeHidden();
      const found = await page.evaluate(async () => {
        const { axe } = window as unknown as { axe: typeof Axe };
        const { violations } = await axe.run("[role=dialog]", {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        });
        return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
      });
      expect(found, words).toEqual([]);
    }
  });
}
