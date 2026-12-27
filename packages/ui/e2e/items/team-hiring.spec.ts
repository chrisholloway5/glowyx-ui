import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props: Readonly<Record<string, unknown>> = {}) =>
  openPiece(page, { id: "team-hiring", show: "block" }, { props });

/** What stands in the grid, in the order in which people see it. */
const seen = (page: Page) =>
  page.locator("li").evaluateAll((items) =>
    items
      .map((item) => {
        const { left, top, width } = item.getBoundingClientRect();
        return {
          name: item.querySelector("a")?.firstChild?.textContent ?? item.textContent,
          left,
          top,
          width,
        };
      })
      .sort((a, b) => (Math.abs(a.top - b.top) > 40 ? a.top - b.top : a.left - b.left)),
  );

test("the chairs stand among the faces, and in rows below them on a phone", { tag }, async ({
  page,
}) => {
  await open(page);
  for (const width of [700, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const names = (await seen(page)).map(({ name }) => name);
    expect(names[names.indexOf("Kofi") + 1]).toBe("Gardener");
    expect(names[names.indexOf("Yasmin") + 1]).toBe("Apprentice joiner");
  }
  for (const width of [220, 320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const items = await seen(page);
    expect(items.slice(-2).map(({ name }) => name)).toEqual(["Gardener", "Apprentice joiner"]);
    const line = await page.locator("dl").evaluate((list) => list.getBoundingClientRect().width);
    for (const { width: own } of items.slice(-2)) expect(own).toBeCloseTo(line, 0);
    // The name of the second list can be read here. In the grid it is for a screen reader alone.
    const name = await page.getByRole("heading", { name: "Free places" }).boundingBox();
    expect(name?.height).toBeGreaterThan(16);
  }
});

test("nobody sits alone in the last row", { tag }, async ({ page }) => {
  const people = (count: number) =>
    Array.from({ length: count }, (_, at) => ({ id: `p${at}`, name: `P${at}` }));
  for (const [width, props] of [
    [768, {}],
    [1280, {}],
    [1280, { people: people(19) }],
    [768, { people: people(19) }],
    [1280, { people: people(29) }],
    [390, { people: people(10) }],
    [390, { people: people(4), places: [] }],
    [768, { people: people(5), places: [] }],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, props);
    // On a phone each chair has a row of its own.
    const items = width < 700 ? page.locator("ul").first().locator("li") : page.locator("li");
    const tops = await items.evaluateAll((all) =>
      all.map((item) => Math.round(item.getBoundingClientRect().top)),
    );
    const last = Math.max(...tops);
    const said = `${tops.length} at ${width} px`;
    expect(tops.filter((top) => Math.abs(top - last) < 8).length, said).toBeGreaterThan(1);
    expect(
      tops.filter((top) => Math.abs(top - Math.min(...tops)) < 8).length,
      said,
    ).toBeGreaterThan(2);
  }
});

test("a chair is as large as a face, and opens wherever it is pressed", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const chair = page.locator("li", { hasText: "Gardener" });
  const box = await chair.locator("> div").boundingBox();
  const face = await page.locator("[data-slot=person-media]").first().boundingBox();
  expect(box?.width).toBeCloseTo(face?.width ?? 0, 0);
  expect(box?.height).toBeCloseTo(face?.height ?? 0, 0);
  await page.mouse.click((box?.x ?? 0) + 30, (box?.y ?? 0) + (box?.height ?? 0) - 20);
  await expect(page).toHaveURL(/#gardener$/);
});

test("a place whose last day is over is gone, and the line says so", { tag }, async ({ page }) => {
  await open(page, { places: [{ role: "Sailmaker", href: "#sail", closes: "2020-03-31" }] });
  await expect(page.getByText("No free places just now.")).toBeVisible();
  await expect(page.getByText("Sailmaker")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Leave us a note" })).toBeVisible();
});

test("the dashed edge can be seen on every ground", async ({ page }) => {
  for (const tone of ["default", "muted", "inverse", "primary"]) {
    await open(page, { tone });
    const contrast = await page
      .locator("li a")
      .first()
      .evaluate((link) => {
        const box = link.closest("li")?.firstElementChild as HTMLElement;
        const ground = (from: Element | null): string => {
          for (let one = from; one; one = one.parentElement) {
            const color = getComputedStyle(one).backgroundColor;
            if (!/^(?:transparent|.*[,/] ?0\))$/.test(color)) return color;
          }
          return "white";
        };
        const canvas = document
          .createElement("canvas")
          .getContext("2d", { willReadFrequently: true });
        const light = (...colors: string[]) => {
          if (!canvas) throw new Error("No canvas");
          for (const color of colors) {
            canvas.fillStyle = color;
            canvas.fillRect(0, 0, 1, 1);
          }
          const [r = 0, g = 0, b = 0] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (part) => {
            const share = part / 255;
            return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const below = ground(box.parentElement);
        const [low = 0, high = 0] = [
          light(below),
          light(below, getComputedStyle(box).borderTopColor),
        ].sort((a, b) => a - b);
        return (high + 0.05) / (low + 0.05);
      });
    expect(contrast, tone).toBeGreaterThan(3);
  }
});
