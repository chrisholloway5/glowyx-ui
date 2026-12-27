import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-frame.fixture");

const chart = (page: Page, label: string) => page.getByRole("figure", { name: label });
/** The boxes of the parts with a slot in one chart, those that can't be seen left out. */
const boxes = (page: Page, label: string, slot: string) =>
  chart(page, label)
    .locator(`[data-slot="${slot}"]`)
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { left, right, top, bottom, width } = el.getBoundingClientRect();
        const seen = width > 0 && getComputedStyle(el).visibility === "visible";
        return seen ? [{ text: el.textContent ?? "", left, right, top, bottom }] : [];
      }),
    );

for (const width of [320, 768, 1280]) {
  test(`index labels never touch, and the last one shows, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    for (const [label, last] of [
      ["Days", /Mar/],
      ["Branches", /Botanical Garden/],
    ] as const) {
      const labels = (await boxes(page, label, "chart-frame-index-label")).sort(
        (a, b) => a.left - b.left,
      );
      expect(labels.length, label).toBeGreaterThan(0);
      expect(labels.at(-1)?.text, label).toMatch(last);
      expect(labels[0]?.left, label).toBeGreaterThanOrEqual(0);
      expect(labels.at(-1)?.right, label).toBeLessThanOrEqual(width);
      labels.forEach((each, i) => {
        const before = labels[i - 1];
        if (before) expect(each.left - before.right, each.text).toBeGreaterThan(2);
      });
    }
    // Numbers in full have their room, too.
    for (const { left, text } of await boxes(page, "Branches", "chart-frame-tick-text")) {
      expect(left, text).toBeGreaterThanOrEqual(0);
    }
  });
}

for (const width of [320, 1280]) {
  test(`the tooltip and the pills stay in the chart at every row, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const slider = page.getByRole("slider", { name: "Branches" });
    await slider.focus();
    await page.keyboard.press("Home");
    const figure = await chart(page, "Branches").boundingBox();
    if (!figure) throw new Error("The chart has no box.");
    for (let row = 0; row < 7; row++) {
      for (const slot of ["chart-tooltip", "chart-frame-value-pill", "chart-frame-index-pill"]) {
        const [box] = await boxes(page, "Branches", slot);
        if (!box) {
          expect(slot).not.toBe("chart-tooltip");
          continue;
        }
        expect(box.left, `${slot} ${row}`).toBeGreaterThanOrEqual(figure.x - 0.5);
        expect(box.right, `${slot} ${row}`).toBeLessThanOrEqual(figure.x + figure.width + 0.5);
      }
      await page.keyboard.press("ArrowRight");
    }
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`a wide plot scrolls under a value axis that stays, with the cursor's row in view, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 900 });
    await open(page, { dir });
    const scroll = chart(page, "Wide").locator('[data-slot="chart-frame-scroll"]');
    /** How far the first row is to the left of what shows. */
    const scrolled = async () => {
      const [plot] = await boxes(page, "Wide", "chart-frame-plot");
      return ((await scroll.boundingBox())?.x ?? 0) - (plot?.left ?? 0);
    };
    // It begins with its first rows, on the left in every page.
    expect(Math.abs(await scrolled())).toBeLessThan(2);
    const [tick] = await boxes(page, "Wide", "chart-frame-tick");
    const slider = page.getByRole("slider", { name: "Wide" });
    await slider.focus();
    const inside = async (row: string) => {
      await expect(slider).toHaveAttribute("aria-valuetext", new RegExp(`^${row}`));
      const view = await scroll.boundingBox();
      const over = await slider.boundingBox();
      const [dot] = await boxes(page, "Wide", "chart-frame-active-dot");
      const [card] = await boxes(page, "Wide", "chart-tooltip");
      if (!view || !over || !dot || !card) throw new Error("There is no plot, dot or tooltip.");
      expect(dot.right).toBeGreaterThan(view.x);
      expect(dot.left).toBeLessThan(view.x + view.width);
      // The tooltip stands beside the row, on the side that has room.
      expect(Math.max(card.left - dot.right, dot.left - card.right)).toBeGreaterThan(0);
      expect(Math.max(card.left - dot.right, dot.left - card.right)).toBeLessThan(40);
      // The slider, and with it the focus ring, stays over the part that shows.
      expect(Math.abs(over.x - view.x)).toBeLessThan(2);
    };
    await page.keyboard.press("End");
    await inside("2026-03-01");
    expect(await scrolled()).toBeGreaterThan(500);
    await page.keyboard.press("Home");
    await inside("2026-01-01");
    expect(await scrolled()).toBeLessThan(100);
    expect((await boxes(page, "Wide", "chart-frame-tick"))[0]?.left).toBe(tick?.left);
    // The page itself doesn't scroll sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(500);
  });
}

test("a mouse meets the row under it", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await open(page);
  const plot = await chart(page, "Branches")
    .locator('[data-slot="chart-frame-plot"]')
    .boundingBox();
  if (!plot) throw new Error("The plot has no box.");
  await page.mouse.move(plot.x + plot.width / 2 + 3, plot.y + 40);
  const title = chart(page, "Branches").locator('[data-slot="chart-tooltip-title"]');
  await expect(title).toHaveText("Airport");
  await page.mouse.move(plot.x + plot.width - 2, plot.y + 40);
  await expect(title).toHaveText("Botanical Garden");
  await page.mouse.move(2, 2);
  await expect(title).toHaveCount(0);
});

test("many names leave a phone its plot, and the tooltip a part of the marks", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  const [plot] = await boxes(page, "Shops", "chart-frame-plot");
  const figure = await chart(page, "Shops").boundingBox();
  if (!plot || !figure) throw new Error("There is no plot.");
  expect(plot.bottom - plot.top).toBeGreaterThan(80);
  // The figure has grown with it: the axis below still lies in it.
  const [axis] = await boxes(page, "Shops", "chart-frame-index-axis");
  expect(axis?.bottom).toBeLessThanOrEqual(figure.y + figure.height + 0.5);
  await page.getByRole("slider", { name: "Shops" }).focus();
  await page.keyboard.press("Home");
  const [card] = await boxes(page, "Shops", "chart-tooltip");
  if (!card) throw new Error("There is no tooltip.");
  expect(card.right - card.left).toBeLessThanOrEqual(0.76 * (plot.right - plot.left));
  await expect(chart(page, "Shops").getByText("3 more", { exact: true })).toBeVisible();
  await expect(chart(page, "Shops").locator('[data-slot="chart-tooltip-row"]:visible')).toHaveCount(
    4,
  );
});

for (const dir of ["ltr", "rtl"] as const) {
  for (const width of [320, 900]) {
    test(`names at the ends of lines keep apart and in the chart, ${dir}, at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await page.evaluate((way) => {
        document.documentElement.dir = way;
      }, dir);
      const plot = (await boxes(page, "Named", "chart-frame-plot"))[0];
      if (!plot) throw new Error("There is no plot.");
      const names = await boxes(page, "Named", "chart-frame-end-label-text");
      const [before, after] = [
        names.filter(({ right }) => right <= plot.left),
        names.filter(({ left }) => left >= plot.right),
      ];
      // A phone has no room for both sides.
      expect(before).toHaveLength(width === 320 ? 0 : 7);
      expect(after).toHaveLength(7);
      for (const side of [before, after]) {
        side.sort((a, b) => a.top - b.top);
        side.forEach((name, i) => {
          expect(name.left).toBeGreaterThanOrEqual(0);
          expect(name.right).toBeLessThanOrEqual(width);
          const above = side[i - 1];
          if (above) expect(name.top - above.top, name.text).toBeGreaterThan(15);
        });
      }
    });
  }
}

test("a low plot writes every other number, and days stand below their hours right to left", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const figure = await chart(page, "Low").boundingBox();
  expect(figure?.height).toBe(80);
  const numbers = (
    await chart(page, "Low")
      .locator('[data-slot="chart-frame-tick"]')
      .evaluateAll((all) =>
        all.flatMap((el) => {
          const { top, height } = el.getBoundingClientRect();
          return height > 0 ? [top] : [];
        }),
      )
  ).sort((a, b) => a - b);
  expect(numbers.length).toBeGreaterThan(1);
  numbers.forEach((top, i) => {
    if (i > 0) expect(top - (numbers[i - 1] as number)).toBeGreaterThan(12);
  });
  // The first day begins with the first label, and midnight has the second one.
  const [days, labels] = [
    (await boxes(page, "Low", "chart-frame-index-major")).filter(({ text }) => text),
    await boxes(page, "Low", "chart-frame-index-label"),
  ];
  const midnight = labels.find(({ text }) => /^12.*AM$/.test(text));
  const second = await chart(page, "Low")
    .locator('[data-slot="chart-frame-index-major"] bdi', { hasText: "Jan 2" })
    .boundingBox();
  if (!midnight || !second || days.length < 2) throw new Error("There are no days.");
  const middle = (midnight.left + midnight.right) / 2;
  expect(Math.abs(second.x + second.width / 2 - middle)).toBeLessThan(40);
});

test("Backspace on the slider stays on the page", { tag: "@engines" }, async ({ page }) => {
  await page.route("http://localhost/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  // A page to go back to: there are browsers that do so with this key, from a slider too.
  await page.goto("http://localhost/before");
  await page.goto("http://localhost/chart");
  await open(page);
  await page.getByRole("slider", { name: "Days" }).focus();
  const left = page.waitForEvent("framenavigated", { timeout: 1000 }).then(
    () => true,
    () => false,
  );
  await page.keyboard.press("Backspace");
  expect(await left).toBe(false);
  await expect(page.getByRole("slider", { name: "Days" })).toBeFocused();
});
