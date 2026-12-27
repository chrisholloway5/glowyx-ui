import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/virtual-table.fixture");
const everywhere = { tag: "@engines" };

const table = (page: Page, name: string) => page.getByRole("table", { name });
const boxOf = (page: Page, name: string) => table(page, name).locator("..");
const rows = (page: Page, name: string) => table(page, name).locator("tbody tr[aria-rowindex]");
const scrollBy = (box: Locator, by: number) =>
  box.evaluate((el, by) => {
    el.scrollTop += by;
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, by);
/** The drawn rows: their number, colour and place in the box. */
const seen = (page: Page, name: string) =>
  rows(page, name).evaluateAll((all) =>
    // Some may have gone since they were looked for.
    all
      .filter(({ isConnected }) => isConnected)
      .map((row) => {
        const box = row.closest("table")?.parentElement?.getBoundingClientRect() as DOMRect;
        const { top, bottom } = row.getBoundingClientRect();
        return {
          at: Number(row.getAttribute("aria-rowindex")),
          id: Number(row.querySelector("th")?.textContent),
          fill: getComputedStyle(row).backgroundColor,
          top: top - box.top,
          bottom: bottom - box.top,
        };
      }),
  );
const widths = (page: Page, name: string) =>
  table(page, name)
    .locator("thead th")
    .evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().width)));

test("draws few of many rows, without a hole wherever it is scrolled to", async ({ page }) => {
  await open(page);
  const box = boxOf(page, "Long");
  for (const by of [0, 350, 1200, 90_000, -400, 400_000, -63]) {
    await scrollBy(box, by);
    await expect
      .poll(async () => {
        const all = await seen(page, "Long");
        const inView = all.filter(({ top, bottom }) => bottom > 45 && top < 400);
        const first = inView[0];
        const last = inView.at(-1);
        // One after the other, and each with its true number.
        return {
          few: all.length < 60,
          whole: Boolean(first && last && first.top <= 45 && last.bottom >= 398),
          inOrder: inView.every(({ at, top }, i) => {
            const before = inView[i - 1];
            return !before || (at === before.at + 1 && Math.abs(top - before.bottom) < 1);
          }),
          named: all.every(({ at, id }) => at === id + 2),
        };
      })
      .toEqual({ few: true, whole: true, inOrder: true, named: true });
  }
});

test(
  "keeps the widths of the columns and each row's stripe while it scrolls",
  everywhere,
  async ({ page }) => {
    await open(page);
    const box = boxOf(page, "Long");
    const first = await widths(page, "Long");
    const fills = new Map<number, string>();
    for (let i = 0; i < 12; i++) {
      for (const { id, fill } of await seen(page, "Long")) {
        expect(fills.get(id) ?? fill, `row ${id}`).toBe(fill);
        fills.set(id, fill);
      }
      await scrollBy(box, 170);
    }
    await scrollBy(box, 60_000);
    for (const { id, fill } of await seen(page, "Long")) {
      expect(fill, `row ${id}`).toBe(fills.get(id % 2));
    }
    expect(fills.get(0)).not.toBe(fills.get(1));
    expect(await widths(page, "Long")).toEqual(first);
  },
);

test("keeps the widths below a header of two rows, too", everywhere, async ({ page }) => {
  await open(page);
  const place = (locator: Locator) =>
    locator.evaluateAll((all) =>
      all.map((each) => {
        const { left, width } = each.getBoundingClientRect();
        return [Math.round(left), Math.round(width)];
      }),
    );
  const cells = () => place(rows(page, "Shared").first().locator("> *"));
  const first = await cells();
  const [, number, text, level] = first.map(([, width]) => width ?? 0);
  // Each as wide as what is in it, as in a table that draws all of its rows.
  expect(text).toBeGreaterThan(2 * Math.max(number ?? 0, level ?? 0));
  const head = (name: string) =>
    place(table(page, "Shared").getByRole("columnheader", { name, exact: true }));
  expect([...(await head("Number")), ...(await head("Text")), ...(await head("Level"))]).toEqual(
    first.slice(1),
  );
  await scrollBy(boxOf(page, "Shared"), 60_000);
  expect(await cells()).toEqual(first);
});

test("takes the widths again when its box gets another one", everywhere, async ({ page }) => {
  await open(page);
  const outer = page.locator("#long");
  await outer.evaluate((el) => {
    el.style.width = "700px";
  });
  const sum = async () => (await widths(page, "Long")).reduce((a, b) => a + b, 0);
  await expect.poll(sum).toBeGreaterThan(660);
  await outer.evaluate((el) => {
    el.style.width = "320px";
  });
  // It doesn't stay wider than it has to be.
  await expect
    .poll(() => boxOf(page, "Long").evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1);
});

test("keeps the focus on a row that scrolls out of sight", async ({ page }) => {
  await open(page);
  const checkbox = table(page, "Long").getByRole("checkbox", {
    name: "Select 4",
    exact: true,
  });
  await checkbox.focus();
  await scrollBy(boxOf(page, "Long"), 20_000);
  await expect(checkbox).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    table(page, "Long").getByRole("checkbox", { name: "Select 5", exact: true }),
  ).toBeFocused();
});

test("goes to a row that was never drawn", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Go" }).click();
  const row = rows(page, "Long").filter({ hasText: "Row 12345" });
  await expect(row).toBeInViewport();
  await expect
    .poll(async () => {
      const found = (await seen(page, "Long")).find(({ id }) => id === 12_345);
      return found ? Math.round((found.top + found.bottom) / 2) : 0;
    })
    .toBeGreaterThan(150);
});

test("a new order begins at the top", async ({ page }) => {
  await open(page);
  const box = boxOf(page, "Long");
  await scrollBy(box, 50_000);
  await table(page, "Long").getByRole("button", { name: "Level" }).click();
  await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBeLessThan(60);
  await expect(rows(page, "Long").first()).toHaveAttribute("aria-rowindex", "2");
});

test("loads the next rows when the last ones come near, once each time", async ({ page }) => {
  await open(page);
  const asked = page.locator("#asked");
  const box = boxOf(page, "Endless");
  await expect(asked).toHaveText("0");
  await expect(table(page, "Endless")).toHaveAttribute("aria-rowcount", "-1");
  for (let i = 1; i <= 4; i++) {
    await scrollBy(box, 100_000);
    await expect(asked).toHaveText(String(i));
    await expect(table(page, "Endless").locator("tr[data-loading]")).toHaveCount(0);
    await scrollBy(box, -600);
  }
  await expect(table(page, "Endless")).toHaveAttribute("aria-rowcount", "151");
  await scrollBy(box, 100_000);
  await expect(rows(page, "Endless").last()).toHaveAttribute("aria-rowindex", "151");
  await expect(asked).toHaveText("4");
});

test("is scrolled by the page, too, below a header that stays", async ({ page }) => {
  await open(page);
  await page.evaluate(() => scrollTo(0, 60_000));
  await expect.poll(async () => (await seen(page, "Page")).length).toBeLessThan(80);
  const head = table(page, "Page").locator("thead");
  await expect.poll(async () => Math.round((await head.boundingBox())?.y ?? -1)).toBe(0);
  const inView = await rows(page, "Page").evaluateAll((all) => {
    const tops = all.map((row) => row.getBoundingClientRect());
    return tops.some(({ top }) => top < 60) && tops.some(({ bottom }) => bottom > innerHeight);
  });
  expect(inView).toBe(true);
});
