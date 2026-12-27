import { expect, type Page, test } from "@playwright/test";
import { itemHref } from "../src/content/kinds";
import { addressIn } from "../src/content/live-address";
import { isOut, liveHref, zipHref } from "../src/content/templates";
import { items } from "../src/lists/items";
import { withBasePath } from "../src/site/base-path";
import { axeProblems } from "./axe-problems";

const templates = items.filter((item) => item.kind === "template");
const [first] = templates;
if (!first) throw new Error("no template is there");
const page1 = itemHref(first);
/** A page of it besides the first, which every template has. */
const other = first.pages.find(({ path }) => path !== "/") ?? first.pages[0];
const otherLive = `${liveHref(first)}${other.path.slice(1)}/`;

const box = (page: Page) => page.locator("main iframe");
const inside = (page: Page) => page.frameLocator("main iframe");
const modeInside = (page: Page) =>
  inside(page)
    .locator("html")
    .evaluate((html) => (html.classList.contains("dark") ? "dark" : "light"));

test("whoever looks for a template gets to it from any page, and into it with one press", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/getting-started/");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Templates" })
    .click();
  await expect(page).toHaveURL(/\/docs\/templates\/$/);
  await expect(page.locator("main h1")).toHaveText("Templates");
  await expect(page.locator("main li")).toHaveCount(templates.length);
  await page.locator("main").getByRole("link", { name: first.title, exact: true }).click();
  await expect(page.locator("main h1")).toHaveText(first.title);
});

test("the address of the live templates leads to their list", async ({ page }) => {
  await page.goto("/templates/");
  await expect(page).toHaveURL(/\/docs\/templates\/$/);
});

for (const item of templates) {
  test(`${item.title} runs in its page, on each of its own pages and at every width`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const wrong: string[] = [];
    page.on("pageerror", ({ message }) => wrong.push(message));
    page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
    await page.goto(itemHref(item));
    const width = () =>
      inside(page)
        .locator("html")
        .evaluate((html) => html.clientWidth);
    // Magazine's front page has its h1 in the masthead, above main. Online Shop's till has a second
    // one in its code, for those without JavaScript: what counts is the one that is seen.
    const heading = inside(page).locator("h1").filter({ visible: true });
    await expect(heading).toHaveCount(1);
    await expect.poll(width).toBe(1280);
    for (const [name, wide] of [
      ["Tablet", 768],
      ["Phone", 360],
    ] as const) {
      await page.getByRole("button", { name, exact: true }).click();
      await expect.poll(width).toBe(wide);
    }
    await expect(page).toHaveURL(/\?size=phone$/);

    const choice = page.getByRole("group", { name: "Page in the preview" });
    for (const { path, query, title } of item.pages) {
      await choice.getByRole("button", { name: title, exact: true }).click();
      const live = addressIn(liveHref(item), { path });
      // Playwright knows it also of a frame that the page itself can't look into.
      const shown = await box(page).elementHandle();
      await expect
        .poll(async () => new URL((await shown?.contentFrame())?.url() ?? "about:blank").pathname)
        .toBe(live);
      await expect(heading).toHaveCount(1);
      // What opens in full is what one looks at.
      const open = page.getByRole("link", { name: "Open the site" });
      await expect(open).toHaveAttribute(
        "href",
        withBasePath(addressIn(liveHref(item), { path, query })),
      );
    }
    expect(wrong).toEqual([]);
  });

  test(`${item.title} can be had as its page says`, async ({ page, request }) => {
    await page.goto(itemHref(item));
    const start = page.getByRole("region", { name: "Start with it" });
    const file = start.getByRole("link", { name: /ZIP/ });
    if (!isOut(item)) {
      await expect(start).toContainText(`version ${item.since} of the package`);
      await expect(file).toHaveCount(0);
      expect((await request.get(zipHref(item))).status()).toBe(404);
      return;
    }
    await expect(start).toContainText(`create-next-app@latest my-site`);
    const [download] = await Promise.all([page.waitForEvent("download"), file.click()]);
    expect(download.suggestedFilename()).toBe(`${item.id}.zip`);
    const answer = await request.get(zipHref(item));
    expect((await answer.body()).subarray(0, 2).toString()).toBe("PK");
  });
}

test("the preview follows the mode of the page, and has a switch of its own", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(page1);
  await expect(inside(page).locator("main h1")).toBeVisible();
  await expect.poll(() => modeInside(page)).toBe("dark");
  const mode = page.getByRole("group", { name: "Preview mode" });
  await mode.getByRole("button", { name: "Light" }).click();
  await expect.poll(() => modeInside(page)).toBe("light");
  // The page around it stays as it is.
  await expect(page.locator("html")).toHaveClass(/dark/);

  // Opened in full, it is as it was looked at.
  await page.getByRole("link", { name: "Open the site" }).click();
  await expect(page).toHaveURL(new RegExp(`${liveHref(first)}$`));
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("Back leaves the page of a template, whatever was looked at in it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/templates/");
  await page.locator("main").getByRole("link", { name: first.title, exact: true }).click();
  await expect(inside(page).locator("main h1")).toBeVisible();
  const choice = page.getByRole("group", { name: "Page in the preview" });
  await choice.getByRole("button", { name: other.title, exact: true }).click();
  await expect(page.getByRole("link", { name: "Open the site" })).toHaveAttribute(
    "href",
    withBasePath(otherLive),
  );
  await page.goBack();
  await expect(page).toHaveURL(/\/docs\/templates\/$/);
});

test("a link in the preview is followed there, and the choice of pages knows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(page1);
  // Its own links are written as in the template, without the last stroke.
  await inside(page)
    .locator(`a[href="${otherLive.replace(/\/$/, "")}"]:visible`)
    .first()
    .click();
  await expect(
    page
      .getByRole("group", { name: "Page in the preview" })
      .getByRole("button", { name: other.title, exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(new RegExp(`${page1}$`));
});

test("Tab goes from the tools through the preview and out of it again", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(page1);
  await expect(inside(page).locator("main h1")).toBeVisible();
  await page.getByRole("button", { name: "Desktop", exact: true }).focus();
  const expected = [
    "Light",
    ...(isOut(first) ? ["Copy command"] : []),
    "Open the site",
    first.pages[0].title,
    "the preview",
    "the preview",
  ];
  const stops: string[] = [];
  for (const _ of expected) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => {
        const at = document.activeElement;
        return at?.tagName === "IFRAME" ? "the preview" : (at?.textContent?.trim() ?? "");
      }),
    );
  }
  expect(stops).toEqual(expected);
  // The arrows go on within a group, and Enter presses.
  await page.getByRole("button", { name: "Light", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect.poll(() => modeInside(page)).toBe("dark");
});

test.describe("without a script", () => {
  test.use({ javaScriptEnabled: false });
  test("the pages say what there is, and lead to it", async ({ page }) => {
    await page.goto("/docs/templates/");
    for (const item of templates) await expect(page.getByText(item.description)).toBeVisible();
    await page.goto(page1);
    await expect(page.locator("main h1")).toHaveText(first.title);
    await expect(page.getByRole("button", { name: "Phone", exact: true })).toBeHidden();
    await expect(page.getByRole("link", { name: "Open the site" })).toBeVisible();
    await page
      .getByRole("region", { name: "Its pages" })
      .getByRole("link", { name: other.title, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${otherLive}$`));
    await expect(page.locator("main h1")).toBeVisible();
  });
});

for (const path of ["/docs/templates/", page1]) {
  for (const colorScheme of ["light", "dark"] as const)
    test(`${path} has no accessibility problems in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await axeProblems(page)).toEqual([]);
    });

  test(`${path} fits a phone with text at 200%`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.locator("main h1")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  for (const width of [360, 1280])
    test(`nothing on ${path} jumps while it loads, ${width} px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => {
        const shifts: number[] = [];
        Object.assign(window, { shifts });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            shifts.push((entry as unknown as { value: number }).value);
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(path, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      const shifts = await page.evaluate(() => (window as unknown as { shifts: number[] }).shifts);
      expect(shifts.reduce((sum, value) => sum + value, 0)).toBeLessThan(0.01);
    });
}
