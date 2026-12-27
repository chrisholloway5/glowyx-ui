import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("combined-chart");

const boxes = (page: Page, name: string, series?: string) =>
  page
    .locator(`[data-slot=combined-chart-${name}]${series ? `[data-series=${series}]` : ""}`)
    .evaluateAll((all) =>
      all
        .map((el) => el.getBoundingClientRect())
        .map(({ left, right, top, bottom }) => ({ left, right, top, bottom })),
    );
type Box = Awaited<ReturnType<typeof boxes>>[number];
const middle = ({ left, right }: Box) => (left + right) / 2;

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `lines meet the middle of their bars, stacks lie on each other, and both zeros on one line: ${dir}`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      await open(page, "Both", { dir });
      const [orders, web, returns] = await Promise.all(
        ["orders", "web", "returns"].map((key) => boxes(page, "bar", key)),
      );
      expect(orders).toHaveLength(4);
      // The corners of the line in pixels: its svg fills the plot, in percent.
      const corners = await page
        .locator("[data-slot=combined-chart-line][data-series=rate]")
        .evaluate((line) => {
          const path = line as SVGPathElement;
          const box = path.ownerSVGElement?.getBoundingClientRect() ?? new DOMRect();
          return Array.from(
            (path.getAttribute("d") ?? "").matchAll(/[ML]([\d.]+) ([\d.]+)/g),
            ([, x]) => box.left + (Number(x) / 100) * box.width,
          );
        });
      expect(corners).toHaveLength(4);
      orders?.forEach((bar, i) => {
        expect(Math.abs(middle(bar) - (corners[i] ?? 0))).toBeLessThan(1);
        expect(Math.abs(bar.top - (web?.[i]?.bottom ?? 0))).toBeLessThan(1.5);
        expect(Math.abs(bar.bottom - (returns?.[i]?.top ?? 0))).toBeLessThan(1.5);
      });

      const zeros = await page.locator("[data-slot=combined-chart-tick]").evaluateAll((all) =>
        all
          .filter((tick) => /^0%?$/.test(tick.textContent ?? ""))
          .map((tick) => {
            const { top, bottom } = tick.getBoundingClientRect();
            return (top + bottom) / 2;
          }),
      );
      expect(zeros).toHaveLength(2);
      expect(Math.abs((zeros[0] ?? 0) - (zeros[1] ?? 0))).toBeLessThan(1);
      expect(Math.abs((zeros[0] ?? 0) - (orders?.[0]?.bottom ?? 0))).toBeLessThan(2);
    },
  );
}

test("a pointer reads a row with each value in its unit", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await open(page, "Both");
  const bar = (await boxes(page, "bar", "orders"))[1];
  if (!bar) throw new Error("February has a bar.");
  await page.mouse.move(middle(bar), bar.top + 5);
  const tooltip = page.locator("[data-slot=chart-tooltip]");
  await expect(tooltip).toContainText("Feb");
  await expect(tooltip).toContainText("200");
  await expect(tooltip).toContainText("4%");
});

test(
  "the second axis goes with its series and gives its room back",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 600 });
    await open(page, "Both");
    const last = async () => (await boxes(page, "bar", "orders"))[3]?.right ?? 0;
    const axis = page.locator("[data-slot=combined-chart-value-axis][data-side=end]");
    await expect(axis).toHaveCount(1);
    const before = await last();
    await page.getByRole("button", { name: /Rate/ }).click();
    await expect(axis).toHaveCount(0);
    expect(await last()).toBeGreaterThan(before + 5);
    await page.getByRole("button", { name: /Rate/ }).click();
    await expect(axis).toHaveCount(1);
  },
);

test(
  "a stack and a bar alone stand beside each other in their band",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 340, height: 600 });
    await open(page, "Beside");
    const [orders, returns, dots] = await Promise.all([
      boxes(page, "bar", "orders"),
      boxes(page, "bar", "returns"),
      boxes(page, "dot"),
    ]);
    expect(dots).toHaveLength(4);
    orders.forEach((bar, i) => {
      const alone = returns[i] as Box;
      expect(alone.left).toBeGreaterThanOrEqual(bar.right - 0.5);
      const centre = (bar.left + alone.right) / 2;
      expect(Math.abs(middle(dots[i] as Box) - centre)).toBeLessThan(1.5);
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(340);
  },
);

test("in forced colours a line can be told from the bars it crosses", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Both");
  const [edge, line] = await page.evaluate(() =>
    ["combined-chart-edge-line", "combined-chart-line"].map((slot) => {
      const path = document.querySelector(`[data-slot=${slot}]`);
      return path ? getComputedStyle(path).stroke : "";
    }),
  );
  expect(edge).toBeTruthy();
  expect(edge).not.toBe(line);
});
