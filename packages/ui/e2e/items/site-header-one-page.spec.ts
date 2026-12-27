import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

// The whole page that the docs show: the header, an opening with its own button, five parts, a last line,
// and the bar at the foot.
const show = { id: "site-header-one-page", show: "block" };

async function openPage(page: Page, width: number, props?: Record<string, unknown>) {
  await page.setViewportSize({ width, height: 700 });
  await openPiece(page, show, props && { props });
}

const footOf = (page: Page) => page.getByRole("navigation", { name: "Where you are" });

test("a link leads to its part, marks it, and is no step of the way back", async ({ page }) => {
  await openPage(page, 1280);
  const bar = page.getByRole("navigation", { name: "Parts of this page" });
  await expect(footOf(page)).toBeHidden();
  const steps = await page.evaluate(() => history.length);
  for (const name of ["Place", "Questions", "People"]) {
    await bar.getByRole("link", { name }).click();
    await expect(bar.locator("[aria-current=true]")).toHaveText(name);
    await expect(page).toHaveURL(new RegExp(`#${name.toLowerCase()}$`));
  }
  expect(await page.evaluate(() => history.length)).toBe(steps);
  await expect(page.locator("#people")).toBeFocused();
});

test("the last part is the current one at the end of the page, short as it is", async ({
  page,
}) => {
  await openPage(page, 1280);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator("header [aria-current=true]")).toHaveText("Questions");
});

test("the action joins when the opening's own button has gone, and moves nothing", async ({
  page,
}) => {
  await openPage(page, 1280);
  const bar = page.locator("header");
  const action = bar.getByRole("link", { name: "Get a ticket" });
  const last = bar.getByRole("link", { name: "Questions" });
  await expect(action).toBeHidden();
  const before = await last.boundingBox();
  await page.evaluate(() => scrollTo(0, 900));
  await expect(action).toBeVisible();
  expect((await last.boundingBox())?.x).toBe(before?.x);
});

test("on a phone the bar at the foot says the part, and its list leads there", async ({ page }) => {
  await openPage(page, 390);
  const foot = footOf(page);
  await expect(foot.getByRole("button")).toHaveText(/On this page/);
  await foot.getByRole("button").click();
  const list = page.getByRole("dialog", { name: "Parts of this page" });
  await list.getByRole("link", { name: "Place" }).click();
  await expect(list).toBeHidden();
  await expect(foot.getByRole("button")).toHaveText(/Place 3 of 5/);
  await expect(page.locator("#place")).toBeFocused();
});

test("the bar at the foot stays in the window, and hides nothing at the page's end", async ({
  page,
}) => {
  await openPage(page, 390);
  const foot = footOf(page);
  const bottomOf = async () => {
    const box = await foot.boundingBox();
    return Math.round((box?.y ?? 0) + (box?.height ?? 0));
  };
  expect(await bottomOf()).toBe(700);
  await page.evaluate(() => scrollTo(0, 1200));
  expect(await bottomOf()).toBe(700);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(foot.getByRole("button")).toHaveText(/Questions 5 of 5/);
  expect(await bottomOf()).toBe(700);
  const last = await page.getByText("for the ninth time").boundingBox();
  const bar = await foot.boundingBox();
  expect((last?.y ?? 999) + (last?.height ?? 0)).toBeLessThanOrEqual((bar?.y ?? 0) + 1);
});

test("what gets the focus stands clear of the bar, and the bar itself moves nothing", async ({
  page,
}) => {
  await openPage(page, 390);
  // Just below the window's edge, where a browser would bring it up by its own height alone.
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "#x";
    link.id = "x";
    link.textContent = "In the programme";
    document.querySelector("#people li")?.append(link);
    scrollTo(0, link.getBoundingClientRect().top + scrollY - 690);
  });
  await page.locator("#x").focus();
  const link = await page.locator("#x").boundingBox();
  const bar = await footOf(page).boundingBox();
  expect((link?.y ?? 999) + (link?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);

  await page.evaluate(() => scrollTo(0, 300));
  await footOf(page).getByRole("button").focus();
  expect(await page.evaluate(() => scrollY)).toBe(300);
});

test("Escape closes the list and gives the focus back to the button", async ({ page }) => {
  await openPage(page, 390);
  const button = footOf(page).getByRole("button");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Parts of this page" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("the list stays below the header in a low window, and opening it moves nothing", async ({
  page,
}) => {
  const many = Array.from({ length: 9 }, (_, at) => ({ id: `p${at}`, label: `Part ${at + 1}` }));
  for (const [part, props] of [
    ["place", undefined],
    ["p4", { parts: many }],
  ] as const) {
    await page.setViewportSize({ width: 740, height: 340 });
    await openPiece(page, show, props && { props });
    await page.locator(`#${part}`).evaluate((one) => one.scrollIntoView());
    const button = footOf(page).getByRole("button");
    await expect(button).toHaveText(part === "place" ? /Place 3 of 5/ : /Part 5 5 of 9/);
    const before = await page.evaluate(() => scrollY);
    await button.focus();
    await page.keyboard.press("Enter");
    const list = page.getByRole("dialog", { name: "Parts of this page" });
    await expect(list.getByRole("link").first()).toBeFocused();
    const [top, header] = [await list.boundingBox(), await page.locator("header").boundingBox()];
    expect(top?.y ?? 0).toBeGreaterThanOrEqual(header?.height ?? 999);
    for (const { label } of props?.parts.slice(1) ?? []) {
      await page.keyboard.press("Tab");
      const link = list.getByRole("link", { name: label });
      await expect(link).toBeFocused();
      // The whole link is seen, where the list scrolls too. Firefox leaves a pixel of it under the edge.
      const [row, box] = [await link.boundingBox(), await list.boundingBox()];
      if (!row || !box) throw new Error("There is no list.");
      expect(row.y).toBeGreaterThanOrEqual(box.y - 1);
      expect(row.y + row.height).toBeLessThanOrEqual(box.y + box.height + 1);
    }
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await page.keyboard.press("Escape");
    await expect(button).toHaveText(part === "place" ? /Place 3 of 5/ : /Part 5 5 of 9/);
  }
});

test("a mark that isn't reached looks another in forced colours too", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openPage(page, 390);
  await page.locator("#place").evaluate((one) => one.scrollIntoView());
  await expect(footOf(page).getByRole("button")).toHaveText(/Place 3 of 5/);
  const colours = await footOf(page)
    .locator("[aria-hidden=true] > span")
    .evaluateAll((all) => all.map((one) => getComputedStyle(one).borderInlineStartColor));
  expect(new Set(colours.slice(0, 3)).size).toBe(1);
  expect(new Set(colours.slice(3)).size).toBe(1);
  expect(colours[4]).not.toBe(colours[0]);
});

const parts = (all: string) => all.split(" ").map((label, n) => ({ id: `part-${n}`, label }));
const bars = {
  "as it comes": {},
  "wide letters": { parts: parts("Programme Community Commemoration Membership") },
  capitals: { parts: parts("PROGRAMME SPEAKERS PLACE TICKETS QUESTIONS") },
  German: {
    parts: parts("Programm Vortragende Veranstaltungsort Übernachtung Eintrittskarten"),
    action: { label: "Eintrittskarte kaufen", href: "#t" },
  },
  Russian: { parts: parts("Программа Участники Место Билеты Вопросы") },
  Japanese: { parts: parts("プログラム 登壇者 会場案内 チケット よくある質問") },
  "more than fit": { parts: parts("Programme ".repeat(14).trim()) },
  "a wide logo": { logoWidth: 18 },
};
test("the links are in the header or at the foot, never in neither or both, and the header has one row", async ({
  page,
}) => {
  for (const [name, props] of Object.entries(bars)) {
    await openPage(page, 1440, props);
    const header = page.locator("header");
    if ("logoWidth" in props) {
      await header
        .locator("a")
        .first()
        .evaluate((logo) => {
          (logo as HTMLElement).style.width = "18rem";
        });
    }
    for (const width of [320, 700, 767, 768, 1023, 1024, 1279, 1280, 1920]) {
      const where = `${name}, ${width}`;
      await page.setViewportSize({ width, height: 700 });
      const up = await header.locator("nav").isVisible();
      expect(await footOf(page).isVisible(), where).toBe(!up);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide, where).toBe(0);
      // On the smallest phones the button stands below the name.
      if (width < 700) continue;
      expect((await header.boundingBox())?.height, where).toBeLessThan(70);
      const [logo, nav] = [header.locator("a").first(), header.locator("nav")];
      if (!up) continue;
      const end = await logo.evaluate((one) => one.getBoundingClientRect().right);
      expect(end, where).toBeLessThanOrEqual((await nav.boundingBox())?.x ?? 0);
    }
  }
});
