import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "team-grid", show: "block" };
const many = (count: number, extra: object = {}) =>
  Array.from({ length: count }, (_, at) => ({
    id: `p${at}`,
    name: at === 1 ? "Wilhelmina Rautenbach-Oosterhuizen" : `Person ${at + 1}`,
    role: at === 2 ? "Head of materials and of everybody who sells them to us" : "Bench",
    ...extra,
  }));

const rows = (all: Element[]) => {
  const tops = all.map((one) => Math.round(one.getBoundingClientRect().top));
  return [...new Set(tops)].map((top) => tops.filter((one) => one === top).length);
};

test("two stand side by side at 320 px, and a long name stays in its column", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show, { props: { people: many(4) } });
  expect(await page.locator("ul > li").evaluateAll(rows)).toEqual([2, 2]);
  const over = await page.locator("ul > li").evaluateAll((all) =>
    all.map((one) => {
      const range = document.createRange();
      range.selectNodeContents(one.querySelector("h3") as HTMLElement);
      return range.getBoundingClientRect().right - one.getBoundingClientRect().right;
    }),
  );
  for (const one of over) expect(one).toBeLessThanOrEqual(1);
});

const expected: Record<number, Record<number, number[]>> = {
  768: {
    3: [3],
    4: [4],
    5: [3, 2],
    6: [3, 3],
    7: [4, 3],
    8: [3, 3, 2],
    9: [3, 3, 3],
    10: [4, 4, 2],
  },
  1280: { 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [4, 4, 2] },
};
for (const [width, counts] of Object.entries(expected)) {
  test(`no row but the last is short, and nobody stands alone, at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: Number(width), height: 900 });
    for (const [count, found] of Object.entries(counts)) {
      await openPiece(page, show, { props: { people: many(Number(count)) } });
      expect(await page.locator("ul > li").evaluateAll(rows), count).toEqual(found);
    }
  });
}

test("below a round portrait's title in the middle, a short row stands in the middle too", async ({
  page,
}) => {
  for (const [width, count] of [
    [390, 3],
    [768, 5],
    [1280, 7],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, show, { props: { people: many(count), look: "round" } });
    const edges = await page.locator("ul").evaluate((list) => {
      const all = Array.from(list.children, (one) => one.getBoundingClientRect());
      const last = all.filter(({ top }) => top === all.at(-1)?.top);
      const own = list.getBoundingClientRect();
      return [(last[0]?.left ?? 0) - own.left, own.right - (last.at(-1)?.right ?? 0)];
    });
    expect(edges[0]).toBeGreaterThan(20);
    expect(Math.abs((edges[0] ?? 0) - (edges[1] ?? 0))).toBeLessThan(2);
  }
});

test("grey pictures get their colour back under the pointer and with the focus", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a touch screen shows the colour at once");
  await openPiece(page, show, { props: { people: many(3, { href: "#p" }), grey: true } });
  const media = page.locator("[data-slot=person-media]").first();
  await expect(media).toHaveCSS("filter", /grayscale\(1\)|grayscale\(100%\)/);
  await page.getByRole("link", { name: "Person 1" }).focus();
  await expect(media).not.toHaveCSS("filter", /grayscale\((1|100%)\)/);
  await page.getByRole("link", { name: "Person 1" }).blur();
  // The surface of the link lies over the picture, so the pointer goes there by its place.
  const box = await media.boundingBox();
  await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 20);
  await expect(media).not.toHaveCSS("filter", /grayscale\((1|100%)\)/);
  await expect(page.getByText("Person 1", { exact: true })).toBeVisible();
});
