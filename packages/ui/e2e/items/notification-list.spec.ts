import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("notification-list");
const everywhere = { tag: "@engines" };

test.beforeEach(({ page }) => page.clock.setFixedTime("2026-12-24T12:30:00Z"));

const rows = (page: Page) => page.locator("[data-slot=notification-item]");
const link = (page: Page, name: string) =>
  page.getByRole("link", { name: new RegExp(`${name} wrote to you$`) });
const more = (page: Page, name: string) =>
  page.getByRole("button", { name: `More about ${name} wrote to you` });
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

test("the row is one link, and its buttons work by themselves", everywhere, async ({ page }) => {
  await open(page, "Comfortable");
  // A press on a button, and between two of them, leaves the row closed.
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByTestId("said")).toHaveText("accepted");
  await expect(link(page, "Ana")).toHaveAccessibleName("Unread Ana wrote to you");
  expect(page.url()).not.toContain("#");

  // Anywhere else in the row opens it: in the quote, and at its very edge.
  const quote = await box(page.locator("[data-slot=notification-quote]"));
  await page.mouse.click(quote.x + 20, quote.y + quote.height / 2);
  await expect(page).toHaveURL(/#Ana$/);
  await expect(link(page, "Ana")).toHaveAccessibleName("Ana wrote to you");
  const row = await box(rows(page).nth(1));
  await page.mouse.click(row.x + 3, row.y + row.height - 3);
  await expect(page).toHaveURL(/#Ben$/);
  // The time too, which lies above the link for its title.
  await rows(page).nth(2).locator("time").click();
  await expect(page).toHaveURL(/#Cleo$/);
  await expect(rows(page).nth(2).locator("time")).toHaveAttribute("title", /\d{4}/);
});

test("Tab stops at the link, each button and the menu", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Safari's Tab key passes over links unless told otherwise");
  await open(page, "Comfortable");
  await page.getByRole("button", { name: "Before" }).focus();
  for (const stop of [
    link(page, "Ana"),
    page.getByRole("button", { name: "Accept" }),
    page.getByRole("button", { name: "Decline" }),
    more(page, "Ana"),
    link(page, "Ben"),
  ]) {
    await page.keyboard.press("Tab");
    await expect(stop).toBeFocused();
  }
  // The row shows it, inside itself, and the words are underlined.
  const line = rows(page).nth(1).locator("[data-slot=notification-row]");
  await expect(line).toHaveCSS("outline-width", "3px");
  await expect(line).toHaveCSS("outline-style", "solid");
  await expect(line).toHaveCSS("outline-offset", "-3px");
});

test("an archived row folds, and the next one has the focus", everywhere, async ({ page }) => {
  await open(page, "Comfortable");
  await more(page, "Ben").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  // Every height of the row until it has gone.
  const heights = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const row = document.querySelectorAll("[data-slot=notification-item]")[1];
        const seen: number[] = [];
        const look = () => {
          if (!row?.isConnected) return resolve(seen);
          seen.push(row.getBoundingClientRect().height);
          requestAnimationFrame(look);
        };
        look();
      }),
  );
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(link(page, "Cleo")).toBeFocused();
  await expect(rows(page)).toHaveCount(2);
  const seen = await heights;
  expect(seen.some((height) => height > 1 && height < (seen[0] ?? 0) - 1)).toBe(true);
  expect(seen).toEqual([...seen].sort((a, b) => b - a));

  // From the last row the focus goes back, and from the only one to what says that there is none.
  await more(page, "Cleo").click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(link(page, "Ana")).toBeFocused();
  await more(page, "Ana").click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(page.getByText("Nothing new")).toBeFocused();
});

test(
  "a row is archived although its list is closed while it folds",
  everywhere,
  async ({ page }) => {
    await open(page, "Closes");
    await more(page, "Ana").click();
    await page.getByRole("menuitem", { name: "Archive" }).evaluate((item: HTMLElement) => {
      item.click();
      const close = [...document.querySelectorAll("button")].find((b) => b.textContent === "Close");
      setTimeout(() => close?.click(), 50);
    });
    await expect(rows(page)).toHaveCount(0);
    await expect(page.getByText("archived")).toBeVisible();
  },
);

test("groups without a row leave no empty box", everywhere, async ({ page }) => {
  await open(page, "Groups");
  const nothing = page.getByText("Nothing new");
  await expect(page.getByText("Today")).toBeVisible();
  await expect(page.getByText("Before", { exact: true }).last()).toBeHidden();
  await expect(nothing).toBeHidden();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("Today")).toBeHidden();
  await expect(nothing).toBeVisible();
  await page.getByRole("button", { name: "Load" }).click();
  await expect(nothing).toBeHidden();
  await expect(page.locator("[data-slot=notification-list-skeleton]").first()).toBeVisible();
});

test("without motion the row goes at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Comfortable");
  await more(page, "Ben").click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(rows(page)).toHaveCount(2);
  await expect(link(page, "Cleo")).toBeFocused();
});

test("the focus stays in the list when the page takes a row away", everywhere, async ({ page }) => {
  await open(page, "Comfortable");
  // From a button in the row, and from the row's menu, which stands elsewhere on the page.
  await page.getByRole("button", { name: "Decline" }).focus();
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(2);
  await expect(link(page, "Ben")).toBeFocused();
  await more(page, "Ben").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(1);
  await expect(link(page, "Cleo")).toBeFocused();
});

test("a quote is held to three lines, and a long name breaks", everywhere, async ({ page }) => {
  await open(page, "Comfortable");
  const quote = page.locator("[data-slot=notification-quote]");
  expect((await box(quote)).height).toBeCloseTo(60, 0);
  await page.getByText("Ana", { exact: true }).evaluate((name) => {
    name.textContent = "W".repeat(60);
  });
  for (const width of [560, 320, 220]) {
    await page.setViewportSize({ width, height: 900 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(width);
  }
});

test("a compact row is one line, with less in a narrow list", everywhere, async ({ page }) => {
  await open(page, "Compact");
  const second = rows(page).nth(1);
  expect((await box(second)).height).toBeCloseTo(41, 0);
  await expect(second.locator("[data-slot=avatar]")).toHaveCSS("width", "24px");
  // The dot stands level with the words.
  const [dot, words] = await Promise.all([
    box(second.locator("[data-slot=notification-dot]")),
    box(second.locator("[data-slot=notification-link]")),
  ]);
  expect(dot.y + dot.height / 2).toBeCloseTo(words.y + words.height / 2, 0);

  await page.setViewportSize({ width: 300, height: 900 });
  const time = await box(second.locator("time"));
  expect(time.y).toBeGreaterThan(
    (await box(second.locator("[data-slot=notification-link]"))).y + 15,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(300);
});

test("reading a row moves nothing in it", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Comfortable");
  const words = () => box(rows(page).nth(1).locator("[data-slot=notification-content]"));
  const before = await words();
  await more(page, "Ben").click();
  await page.getByRole("menuitem", { name: "Mark as read" }).click();
  await expect(link(page, "Ben")).toHaveAccessibleName("Ben wrote to you");
  expect(await words()).toEqual(before);
});

for (const scene of ["Comfortable", "Compact"]) {
  for (const width of [320, 1000]) {
    test(
      `${scene}: nothing moves when React wakes the page, ${width}px wide`,
      everywhere,
      async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await open(page, scene, { hydrate: "never" });
        const look = () =>
          rows(page).evaluateAll((all) =>
            all.flatMap((row) =>
              ["row", "content", "more", "dot"].map((part) => {
                const element = row.querySelector(`[data-slot=notification-${part}]`);
                const { x, y, width, height } = element?.getBoundingClientRect() ?? new DOMRect();
                return `${part} ${[x, y, width, height].map(Math.round).join(" ")}`;
              }),
            ),
          );
        const before = await look();
        await page.addScriptTag({ url: `${page.url()}.js` });
        await awake(page);
        // The date has become words.
        await expect(rows(page).first().locator("time")).toContainText("3");
        await expect(rows(page).first().locator("time")).toContainText("ago");
        expect(await look()).toEqual(before);
      },
    );
  }
}

test("the server's time is the one that the page wakes with", everywhere, async ({ page }) => {
  await open(page, "Known", { hydrate: "never" });
  const time = rows(page).first().locator("time");
  await expect(time).toHaveText("3 hours ago");
  await page.addScriptTag({ url: `${page.url()}.js` });
  await awake(page);
  await expect(time).toHaveText("3 hours ago");
});

test(
  "new ones wait at the top, and nothing moves until they are asked for",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    const scroller = page.getByTestId("box");
    await scroller.evaluate((element) => element.scrollTo(0, 600));
    const top = () => scroller.evaluate((element) => element.scrollTop);
    const seen = rows(page).nth(9);
    const before = await box(seen);
    await page.getByRole("button", { name: "News" }).click();
    const show = page.getByRole("button", { name: "Show 3 new" });
    await expect(show).toBeInViewport();
    expect((await box(seen)).y).toBeCloseTo(before.y, 0);
    await show.click();
    await expect(rows(page).first()).toContainText("Person -3");
    await expect(rows(page).first().getByRole("button").first()).toBeFocused();
    await expect.poll(top).toBeLessThan(20);
    await expect(show).toHaveCount(0);
  },
);

test(
  "a thousand rows: those out of sight cost nothing, and one that is read is drawn alone",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    const last = rows(page).last();
    await expect(last).toHaveCSS("content-visibility", "auto");
    await expect(rows(page).first()).toHaveCSS("content-visibility", "visible");
    await page.evaluate(() => {
      const touched = new Set<Element>();
      new MutationObserver((changes) => {
        for (const { target } of changes) {
          const row = (target as Element).closest?.("[data-slot=notification-item]");
          if (row) touched.add(row);
        }
        document.documentElement.dataset.touched = `${touched.size}`;
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await rows(page)
      .nth(2)
      .getByRole("button", { name: /Person 2/ })
      .first()
      .click();
    await expect(page.getByTestId("said")).toHaveText("read 2");
    expect(Number(await page.locator("html").getAttribute("data-touched"))).toBeLessThanOrEqual(1);
    // The list still ends with the last one.
    await last.scrollIntoViewIfNeeded();
    await expect(last).toContainText("Person 999");
    await expect(last).toBeInViewport();
  },
);

test("from right to left the picture stands at the right", everywhere, async ({ page }) => {
  await open(page, "Comfortable", { dir: "rtl" });
  const row = await box(rows(page).first());
  const picture = await box(rows(page).first().locator("[data-slot=avatar]"));
  const menu = await box(more(page, "Ana"));
  expect(picture.x).toBeGreaterThan(row.x + row.width / 2);
  expect(menu.x).toBeLessThan(row.x + 20);
});

test("on paper all rows are drawn", async ({ page }) => {
  await open(page, "Many");
  await page.emulateMedia({ media: "print" });
  await expect(rows(page).last()).toHaveCSS("content-visibility", "visible");
});
