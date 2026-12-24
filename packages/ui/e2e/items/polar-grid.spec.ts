import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/polar-grid.fixture");

/** Where the grid in a card, its names and its circle are, from the card's top left corner. */
const measure = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((card) => {
    const from = card.getBoundingClientRect();
    const box = (el: Element) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return {
        left: left - from.left,
        right: right - from.left,
        top: top - from.top,
        bottom: bottom - from.top,
      };
    };
    const names = [...card.querySelectorAll<HTMLElement>("[data-slot=plot-name]")];
    const key = card.querySelector("[data-slot=plot-key]");
    const spoken = key && getComputedStyle(key).display !== "none" ? key : null;
    return {
      width: from.width,
      height: from.height,
      circle: box(card.querySelector("[data-slot=plot-square]") as Element),
      names: names.map((el) => ({
        ...box(el),
        // biome-ignore lint/performance/useDomNodeTextContent: of the name and the number in it, one is hidden
        text: el.innerText,
        cut: el.scrollWidth > el.clientWidth + 1,
      })),
      key: spoken ? { ...box(spoken), text: spoken.textContent } : null,
    };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`keeps every name inside its card and off the circle, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    for (const kind of ["long", "short"]) {
      for (const width of [240, 288, 319, 321, 400, 700]) {
        const plot = await measure(page, `${kind}-${width}`);
        const radius = (plot.circle.right - plot.circle.left) / 2;
        const middle = {
          x: (plot.circle.right + plot.circle.left) / 2,
          y: (plot.circle.top + plot.circle.bottom) / 2,
        };
        expect(radius, `${kind} ${width}`).toBeGreaterThan(50);
        for (const name of plot.names) {
          const where = `${kind} ${width} ${name.text}`;
          expect(name.left, where).toBeGreaterThanOrEqual(-0.5);
          expect(name.right, where).toBeLessThanOrEqual(plot.width + 0.5);
          expect(name.top, where).toBeGreaterThanOrEqual(-0.5);
          expect(name.bottom, where).toBeLessThanOrEqual((plot.key?.top ?? plot.height) + 0.5);
          expect(name.cut, where).toBe(false);
          // The nearest point of its box to the middle.
          const x = Math.max(name.left - middle.x, 0, middle.x - name.right);
          const y = Math.max(name.top - middle.y, 0, middle.y - name.bottom);
          expect(Math.hypot(x, y), where).toBeGreaterThan(radius);
        }
      }
    }
  });
}

test("turns names into numbers with a key under 20rem, but short ones", async ({ page }) => {
  await open(page);
  const narrow = await measure(page, "long-319");
  expect(narrow.names.map(({ text }) => text)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  expect(narrow.key?.text).toContain("Donaudampfschifffahrt");
  expect(narrow.key?.right).toBeLessThanOrEqual(319.5);
  const wide = await measure(page, "long-321");
  expect(wide.names[5]?.text).toBe("Accessibility");
  expect(wide.key).toBeNull();
  const short = await measure(page, "short-240");
  expect(short.names[1]?.text).toBe("NE");
  expect(short.key).toBeNull();
});

test("keeps the rings' numbers apart in a small grid", async ({ page }) => {
  await open(page);
  for (const [name, count] of [
    ["short-240", 2],
    ["long-288", 2],
    ["long-321", 2],
    ["long-400", 2],
    ["short-700", 4],
  ] as const) {
    const numbers = await page.getByTestId(name).evaluate((card) =>
      [...card.querySelectorAll("[data-slot=plot-ring-text]")]
        .map((el) => el.getBoundingClientRect())
        .filter(({ height }) => height > 0)
        .map(({ top, bottom }) => ({ top, bottom })),
    );
    expect(numbers, name).toHaveLength(count);
    for (let i = 1; i < numbers.length; i++) {
      // From the rim inwards, so each is below the one before.
      expect(numbers[i]?.top, name).toBeGreaterThanOrEqual((numbers[i - 1]?.bottom ?? 0) - 0.5);
    }
  }
});

test("keeps its names with 200% text", async ({ page }) => {
  await open(page, { host: "html{font-size:200%}" });
  const plot = await measure(page, "long-700");
  for (const name of plot.names) {
    expect(name.left, name.text).toBeGreaterThanOrEqual(-0.5);
    expect(name.right, name.text).toBeLessThanOrEqual(700.5);
    expect(name.top, name.text).toBeGreaterThanOrEqual(-0.5);
  }
});
