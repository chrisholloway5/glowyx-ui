import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "docs-page", show: "block" };
const tree = ["Start", "Write", "Publish", "Run it"].map((title, group) => ({
  title,
  pages: Array.from({ length: 50 }, (_, at) => ({
    title: `${title} ${at + 1}`,
    href: `/docs/${group}/${at + 1}`,
  })),
}));
const list = (page: Page) => page.getByRole("navigation", { name: "Guide" });
const contents = (page: Page) => page.getByRole("navigation", { name: "On this page" });
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} isn't drawn`);
  return box;
};

test("two hundred pages: the link that was pressed stays where it is on the next page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show, { props: { tree, path: "/docs/1/1" } });
  // The page would leave for an address that isn't there.
  await page.evaluate(() => addEventListener("click", (event) => event.preventDefault()));
  await list(page).getByRole("button", { name: "Publish" }).click();
  const link = () => list(page).getByRole("link", { name: "Publish 31", exact: true });
  await link().click();
  // Where it was pressed: before, its group may still be opening, and the list moves with it.
  const before = (await link().boundingBox())?.y ?? 0;
  await openPiece(page, show, { props: { tree, path: "/docs/2/31" } });
  await expect(link()).toHaveAttribute("aria-current", "page");
  await expect
    .poll(async () => Math.abs(((await link().boundingBox())?.y ?? 0) - before))
    .toBeLessThan(2);
  // The page itself begins at its top.
  expect(await page.evaluate(() => scrollY)).toBe(0);

  // From a search, with nothing kept: the page is in sight all the same.
  await page.evaluate(() => sessionStorage.clear());
  await openPiece(page, show, { props: { tree, path: "/docs/3/50" } });
  await expect(list(page).getByRole("link", { name: "Run it 50" })).toBeInViewport();
});

test("two hundred pages: the list keeps its place whichever link leads on", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const open = (path: string, pages = tree) =>
    openPiece(page, show, { props: { tree: pages, path } });
  const group = (name: string) => list(page).getByRole("button", { name, exact: true });
  const far = () => list(page).evaluate((nav) => nav.parentElement?.scrollTop ?? 0);
  await open("/docs/1/1");
  await group("Publish").click();
  await list(page).evaluate((nav) => nav.parentElement?.scrollTo(0, 60));

  // By Next, a link in the text or the search, and by a reload: no link of the list was pressed.
  for (const path of ["/docs/1/2", "/docs/1/2"]) {
    await open(path);
    await expect(group("Publish")).toHaveAttribute("aria-expanded", "true");
    await expect.poll(far).toBe(60);
  }
  // A search led to a page far away in a group that was folded.
  await open("/docs/3/40");
  await expect(group("Publish")).toHaveAttribute("aria-expanded", "true");
  await expect(list(page).getByRole("link", { name: "Run it 40" })).toBeInViewport();
  const there = await far();
  // By a reload, with two groups to open again above it.
  await open("/docs/3/40");
  await expect.poll(far).toBe(there);

  // Another list, such as that of the API, has a place of its own.
  const other = tree.map(({ title, pages }) => ({
    title,
    pages: pages.map(({ href, ...each }) => ({ ...each, href: `/api${href}` })),
  }));
  await open("/api/docs/0/1", other);
  await expect(group("Publish")).toHaveAttribute("aria-expanded", "false");
  await expect.poll(far).toBe(0);
  await expect(list(page).getByRole("link", { name: "Start 1", exact: true })).toBeInViewport();
  await open("/docs/3/40");
  await expect.poll(far).toBe(there);
});

test("forty groups: one opens where it is, and the list doesn't run away", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const parts = Array.from({ length: 40 }, (_, part) => ({
    title: `Part ${part + 1}`,
    pages: Array.from({ length: 10 }, (_, at) => ({
      title: `Page ${part + 1}.${at + 1}`,
      href: `/docs/${part + 1}/${at + 1}`,
    })),
  }));
  await openPiece(page, show, { props: { tree: parts, path: "/docs/40/2" } });
  await expect(list(page).getByRole("link", { name: "Page 40.2", exact: true })).toBeInViewport();
  const group = list(page).getByRole("button", { name: "Part 37" });
  await expect(group).toBeInViewport();
  const before = (await group.boundingBox())?.y ?? 0;
  // As a screen reader presses it: the focus stays where it was.
  await group.dispatchEvent("click");
  await expect(list(page).getByRole("link", { name: "Page 37.1", exact: true })).toBeVisible();
  // The browser would bring the current page back in the frames while the group opens.
  await page.waitForTimeout(500);
  expect(Math.abs(((await group.boundingBox())?.y ?? 0) - before)).toBeLessThan(2);
});

test("the last heading can be marked, however little stands below it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await openPiece(page, show);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(contents(page).locator("[aria-current]")).toHaveText("Try it alone");
});

for (const width of [390, 1024]) {
  test(`a jump ends below the bars at ${width} px, which say where people are`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    await page.evaluate(() => {
      location.hash = "connection";
    });
    const heading = page.locator("#connection");
    await expect(heading).toBeInViewport();
    const bar = await boxOf(page, "[data-slot=table-of-contents-trigger]");
    const header = await boxOf(page, "header");
    expect(Math.abs(bar.y - header.y - header.height)).toBeLessThan(1.5);
    expect((await heading.boundingBox())?.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    await expect(page.locator("[data-slot=table-of-contents-current]")).toHaveText(
      "When the connection breaks off",
    );
    if (width < 1024) {
      const own = await page.getByRole("button", { name: "Guide: Write together" }).boundingBox();
      expect(Math.abs((own?.y ?? 0) - bar.y)).toBeLessThan(1.5);
      expect(own?.height).toBe(bar.height);
      // The two buttons share the bar: neither lies over the other's words.
      const words = await boxOf(page, "[data-slot=table-of-contents-current]");
      expect((own?.x ?? 0) + (own?.width ?? 0)).toBeLessThanOrEqual(words.x + 1);
    } else {
      // The list of pages goes on right below the header.
      const column = await list(page).evaluate(
        (nav) => nav.parentElement?.getBoundingClientRect().top ?? 0,
      );
      expect(Math.abs(column - header.y - header.height)).toBeLessThan(1.5);
    }
  });
}

test("on a phone the list opens at the page people are on, and gives the focus back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show, { props: { tree, path: "/docs/2/40" } });
  const button = page.getByRole("button", { name: "Guide: Write together" });
  await page.evaluate(() => scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(600);
  await button.focus();
  // Going into the bar moves nothing.
  expect(await page.evaluate(() => scrollY)).toBe(600);
  await page.keyboard.press("Enter");
  const own = page.getByRole("dialog").getByRole("link", { name: "Publish 40" });
  await expect(own).toBeFocused();
  await expect(own).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("nothing is wider than the window, and long code scrolls in its frame", async ({ page }) => {
  await openPiece(page, show);
  for (const width of [320, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide, `${width}`).toBe(0);
  }
});

test("from right to left the names and types of options stay in the order of code", async ({
  page,
}) => {
  await openPiece(page, show, { dir: "rtl" });
  const code = page.getByRole("table").locator("code");
  await expect(code.first()).toBeVisible();
  const directions = await code.evaluateAll((all) =>
    all.map((one) => getComputedStyle(one).direction),
  );
  expect(new Set(directions)).toEqual(new Set(["ltr"]));
});

test("on paper there is the text alone, with all tabs one after another", async ({ page }) => {
  await openPiece(page, show);
  await page.emulateMedia({ media: "print" });
  for (const command of ["npm install", "pnpm add", "yarn add"]) {
    await expect(page.getByText(`${command} @quillfen/together`).first()).toBeVisible();
  }
  await expect(page.locator("nav").filter({ hasText: "What Quillfen is" })).toHaveCount(1);
  await expect(page.locator("nav").filter({ hasText: "What Quillfen is" })).toBeHidden();
  await expect(page.locator("[data-slot=table-of-contents]")).toBeHidden();
  await expect(page.getByText("Guide 3.2")).toBeVisible();
  const address = await page
    .getByRole("link", { name: "The Storage API" })
    .evaluate((link) => getComputedStyle(link, "::after").content);
  expect(address).toContain("developer.mozilla.org");
});

test("without scripts the text, the lists and the links are all there", async ({
  page,
  browser,
}) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show, { props: { tree, path: "/docs/1/2" } });
    const still = await withoutScripts(browser, page);
    await expect(still.getByText("yarn add @quillfen/together").first()).toBeVisible();
    // Also in a group that is folded.
    const far = still.getByRole("link", { name: "Run it 50" });
    await far.scrollIntoViewIfNeeded();
    await expect(far).toBeInViewport();
    await expect(still.getByRole("link", { name: "Try it alone" })).toBeVisible();
    // The list doesn't push the text away.
    expect((await still.getByRole("heading", { level: 1 }).boundingBox())?.y).toBeLessThan(800);
    const wide = await still.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide).toBe(0);
    await still.context().close();
  }
});
