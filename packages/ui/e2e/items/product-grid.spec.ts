import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/product-grid.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't there.");
  return found;
};

/** What the browser makes of a grid at some widths of it. */
const measure = (page: Page, id: string, widths: number[]) =>
  page.evaluate(
    ([id, widths]) => {
      const section = document.getElementById(id) as HTMLElement;
      const list = section.querySelector("ul") as HTMLElement;
      const items = [...list.children] as HTMLElement[];
      return widths.map((width) => {
        section.style.width = `${width}px`;
        const outer = list.getBoundingClientRect();
        const boxes = items.map((item) => item.getBoundingClientRect());
        const [first] = boxes as [DOMRect];
        const rows = new Map<number, number>();
        for (const { top, width } of boxes) {
          const row = Math.round(top);
          rows.set(row, (rows.get(row) ?? 0) + Math.round(width / first.width));
        }
        const wideOf = (span: string) =>
          boxes[items.findIndex((item) => item.dataset.span === span)]?.width ?? 0;
        const gap = Number.parseFloat(getComputedStyle(list).columnGap);
        const columns = Math.round((outer.width + gap) / (first.width + gap));
        return {
          width,
          columns,
          column: first.width,
          // How many columns the wide one takes, and whether anything stands out of the grid.
          two: Math.round((wideOf("2") + gap) / (first.width + gap)),
          row: Math.round((wideOf("row") + gap) / (first.width + gap)),
          isInside: boxes.every(
            ({ left, right }) => left >= outer.left - 1 && right <= outer.right + 1,
          ),
          // The last row alone may end early.
          holes: [...rows]
            .sort(([a], [b]) => a - b)
            .slice(0, -1)
            .filter(([, sum]) => sum < columns).length,
        };
      });
    },
    [id, widths] as const,
  );

const widths = Array.from({ length: 45 }, (_, index) => 200 + index * 31);

for (const [id, least, most] of [
  ["mixed", 220, 5],
  ["compact", 112, 5],
  ["own", 140, 8],
] as const) {
  test(`has as many columns as fit at any width, without a hole beside what is wide: ${id}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await openPage(page);
    for (const at of await measure(page, id, widths)) {
      const where = `at ${at.width} px`;
      expect(at.isInside, where).toBe(true);
      expect(at.columns, where).toBeLessThanOrEqual(most);
      expect(at.column, where).toBeGreaterThanOrEqual(Math.min(least, at.width) - 1);
      expect(at.row, where).toBe(at.columns);
      expect(at.two, where).toBe(Math.min(2, at.columns));
      expect(at.holes, where).toBe(0);
    }
  });
}

test("a phone has two columns in compact and one else, and large text one in both", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openPage(page);
  const columnsAt = async (id: string, width: number) =>
    (await measure(page, id, [width]))[0]?.columns;
  expect(await columnsAt("compact", 288)).toBe(2);
  expect(await columnsAt("mixed", 288)).toBe(1);
  expect(await columnsAt("mixed", 1400)).toBe(5);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await columnsAt("compact", 288)).toBe(1);
  expect(await columnsAt("mixed", 1400)).toBe(2);
});

test("one product alone is as wide as a column", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await openPage(page);
  const [grid, item] = [page.locator("#one"), page.locator("#one li")];
  expect((await box(item)).width).toBeLessThan((await box(grid)).width / 3);
});

test("Enter on the button brings more, and goes on at the first new one", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const shop = page.locator("#shop");
  await shop.getByRole("button", { name: "Show more products" }).focus();
  await page.keyboard.press("Enter");
  const fifth = shop.getByRole("listitem").nth(4);
  await expect(fifth).toBeFocused();
  await expect(fifth).toBeInViewport();
  await expect(fifth).toHaveCSS("outline-style", "solid");
  await expect(shop.getByRole("listitem")).toHaveCount(30);
  await expect(shop.getByRole("link", { name: "Chair 5", exact: true })).toBeVisible();
});

test("while other products come the old ones can't be reached, and then the new ones can", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const shop = page.locator("#shop");
  const soon = shop.getByRole("button", { name: "Lamps, soon" });
  await shop.getByRole("button", { name: "Lamps", exact: true }).click();
  await soon.focus();
  // Over the goods and the button below them.
  await expect(shop.getByRole("list", { includeHidden: true })).toHaveAttribute(
    "aria-busy",
    "true",
  );
  const stops = async () => page.evaluate(() => document.activeElement?.textContent);
  const link = shop.getByRole("link", { name: "After the goods" });
  await link.focus();
  await page.keyboard.press("Shift+Tab");
  expect(await stops()).toBe("Lamps, soon");
  await expect(shop.getByRole("listitem")).toHaveCount(4);
  await expect(shop.getByRole("listitem").first()).toContainText("Lamp 1");
  await expect(shop.getByText("4 products", { exact: true }).first()).toBeVisible();
  await expect(soon).toBeFocused();
});

test("whoever is at a product when others are asked for is at it again afterwards", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const shop = page.locator("#shop");
  await shop.getByRole("button", { name: "Lamps", exact: true }).click();
  const lamp = shop.getByRole("link", { name: "Lamp 2", exact: true });
  await expect(lamp).toBeVisible();
  // As with a filter that waits until somebody has typed enough, and has gone on by then.
  await shop.getByRole("button", { name: "Lamps, soon" }).click();
  await lamp.focus();
  await expect(shop.locator("[aria-busy=true]").first()).toBeAttached();
  await expect(lamp).not.toBeFocused();
  await expect(lamp).toBeFocused();
});

test("the button that brings everything back hands the focus to the first product", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const shop = page.locator("#shop");
  await shop.getByRole("button", { name: "Rugs" }).click();
  await shop.getByRole("button", { name: "Show all" }).focus();
  await page.keyboard.press("Enter");
  await expect(shop.getByRole("listitem").first()).toContainText("Chair 1");
  await expect(shop.getByRole("listitem").first()).toBeFocused();
  await page.keyboard.press("Tab");
  // The first product, or the button below them where Tab passes over links.
  await expect(shop.locator("[data-slot=product-grid] :focus")).toHaveText(
    /^(Chair 1|Show more products.*)$/,
  );
});

test("a ring round a card far down isn't cut off", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  const cut = await page.locator("#mixed li").evaluateAll((items) =>
    items.filter((item) => {
      const { contentVisibility, overflowClipMargin } = getComputedStyle(item) as unknown as Record<
        string,
        string | undefined
      >;
      return contentVisibility === "auto" && Number.parseFloat(overflowClipMargin ?? "0") < 6;
    }),
  );
  expect(cut).toEqual([]);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large numbers fit into 220 pixels, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPage(page, { dir });
    const outer = await box(page.locator("#narrow"));
    for (const part of await page.locator("#narrow [data-slot]").all()) {
      const inner = await part.boundingBox();
      // What only a screen reader reads is one pixel wide.
      if (!inner || inner.width <= 1) continue;
      expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
    }
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      }),
    ).toBe(0);
  });
}
