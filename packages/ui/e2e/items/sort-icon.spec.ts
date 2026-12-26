import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sort-icon.fixture");

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

/** What can be seen of a part, and the middle of it in units of the icon's grid. */
const parts = (page: Page, kind: string) =>
  page.getByTestId(kind).evaluate((heading) => {
    const box = (heading.querySelector("svg") as SVGSVGElement).getBoundingClientRect();
    return Array.from(heading.querySelectorAll("path"), (path) => {
      const at = path.getBoundingClientRect();
      const grid = (px: number) => (px / box.height) * 24;
      return {
        seen: Number(getComputedStyle(path).opacity),
        x: grid(at.x + at.width / 2 - box.x),
        y: grid(at.y + at.height / 2 - box.y),
      };
    });
  });

/** Within half a unit, since engines measure a line a little differently. */
const about = (units: number) => expect.closeTo(units, 0);

const widths = (page: Page) =>
  page
    .locator("th")
    .evaluateAll((headings) => headings.map((one) => one.getBoundingClientRect().width));

test("follows aria-sort, and no column changes its width", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const before = await widths(page);
  const sort = page.getByRole("button", { name: "Sort" });
  const middle = (up: number, down: number) => [
    expect.objectContaining({ seen: up, x: about(12) }),
    expect.objectContaining({ seen: down, x: about(12) }),
  ];
  expect((await parts(page, "arrows")).map(({ seen, x }) => [seen, x])).toEqual([
    [1, about(7.5)],
    [1, about(16.5)],
  ]);

  await sort.click();
  await settled(page);
  expect(await parts(page, "arrows")).toEqual(middle(1, 0));
  expect(await parts(page, "chevrons")).toEqual(middle(1, 0));
  // A over Z.
  expect(await parts(page, "letters")).toEqual([
    { seen: 1, x: about(12), y: about(6) },
    { seen: 1, x: about(12), y: about(18) },
  ]);
  expect(await widths(page)).toEqual(before);

  await sort.click();
  await settled(page);
  expect(await parts(page, "arrows")).toEqual(middle(0, 1));
  expect(await parts(page, "chevrons")).toEqual(middle(0, 1));
  expect((await parts(page, "letters")).map(({ y }) => y)).toEqual([about(18), about(6)]);
  expect(await widths(page)).toEqual(before);
});

for (const dark of [false, true]) {
  test(`the quiet state keeps 3 to 1, ${dark ? "dark" : "light"}`, async ({ page }) => {
    await open(page, { dark });
    const contrast = await page.getByTestId("arrows").evaluate((heading) => {
      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("no canvas");
      const light = (color: string) => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0] = Array.from(context.getImageData(0, 0, 1, 1).data, (part) => {
          const share = part / 255;
          return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "var(--background)";
      const seen = [
        light(getComputedStyle(heading.querySelector("svg") as SVGSVGElement).color),
        light(getComputedStyle(probe).color),
      ].sort((a, b) => b - a) as [number, number];
      return (seen[0] + 0.05) / (seen[1] + 0.05);
    });
    expect(contrast).toBeGreaterThan(3);
    // Not black or white: it is quieter than a sorted one.
    expect(contrast).toBeLessThan(12);
  });
}

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Sort" }).click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect((await parts(page, "arrows")).map(({ seen }) => seen)).toEqual([1, 0]);
  });
});
