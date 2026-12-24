import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// A scrollbar that takes room, as on Windows: headless browsers hide theirs.
const open = fixture(
  "../items/container.fixture",
  "body{margin:0} ::-webkit-scrollbar{width:16px;height:16px} html{overflow-y:scroll}",
);

const box = (page: Page, name: string) =>
  page.getByTestId(name, { exact: true }).evaluate((el) => {
    const { left, right, width } = el.getBoundingClientRect();
    return { left, right, width };
  });

/** How wide the page is without its scrollbar. Fails when it scrolls sideways. */
async function pageWidth(page: Page): Promise<number> {
  const { client, scroll } = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(scroll).toBe(client);
  return client;
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`a wide page, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 700 });
    await open(page, { dir });
    const width = await pageWidth(page);
    const content = await box(page, "content");
    expect(content.width).toBe(56 * 16);
    expect(content.left).toBeCloseTo((width - content.width) / 2, 0);

    // The one inside keeps to its own width, and its bleed goes as far as the margin of the outer one.
    const inner = await box(page, "inner content");
    expect(inner.width).toBe(40 * 16);
    const innerBleed = await box(page, "inner bleed");
    expect(innerBleed.left).toBe(inner.left - 32);
    expect(innerBleed.right).toBe(inner.right + 32);
    // Not a child of the Container, a bleed to the screen stops at the margin.
    const deep = await box(page, "deep bleed");
    expect(deep.left).toBe(content.left - 32);

    // Beside a sidebar, a bleed to the screen ends at the sidebar.
    const [sidebar, main] = [await box(page, "sidebar"), await box(page, "page")];
    const region = width - sidebar.width;
    expect(main.width).toBeCloseTo(region, 0);
    const inPage = await box(page, "page content");
    expect(inPage.width).toBe(40 * 16);
    expect(inPage.left - main.left).toBeCloseTo((region - inPage.width) / 2, 0);
    for (const name of ["screen bleed", "inset bleed", "band"]) {
      const bleed = await box(page, name);
      expect(bleed.left).toBeCloseTo(main.left, 1);
      expect(bleed.right).toBeCloseTo(main.right, 1);
    }
    for (const name of ["inset content", "band content"]) {
      const inside = await box(page, name);
      expect(inside.left).toBeCloseTo(inPage.left, 1);
      expect(inside.right).toBeCloseTo(inPage.right, 1);
    }

    const start = await box(page, "start content");
    expect(dir === "ltr" ? start.left : width - (start.right - (await offset(page)))).toBe(32);
    expect(start.width).toBe(40 * 16);
    const startInset = await box(page, "start inset");
    expect(startInset.left).toBeCloseTo(start.left, 1);
    expect(startInset.right).toBeCloseTo(start.right, 1);
    expect((await box(page, "start bleed")).width).toBe(width);

    const full = await box(page, "full content");
    expect(full.width).toBe(width - 64);
    expect((await box(page, "full inset")).left).toBeCloseTo(full.left, 1);
  });
}

/** Where the page begins: from right to left, some browsers put the scrollbar at the left. */
const offset = (page: Page) => page.evaluate(() => document.body.getBoundingClientRect().left);

test.describe("on a phone", () => {
  test.use({ viewport: { width: 336, height: 700 } });

  test("only the outer margin is left, and a bleed reaches the edges", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { host: "[data-testid=sidebar]{display:none}" });
    const width = await pageWidth(page);
    for (const name of ["content", "inner content", "page content", "band content"]) {
      const { left, right } = await box(page, name);
      expect(left).toBe(16);
      expect(right).toBe(width - 16);
    }
    for (const name of ["inner bleed", "deep bleed", "screen bleed", "inset bleed", "band"]) {
      const { left, right } = await box(page, name);
      expect(left).toBe(0);
      expect(right).toBe(width);
    }
    // What is wider than the page scrolls by itself.
    expect((await box(page, "table")).width).toBe(width - 32);
  });
});
