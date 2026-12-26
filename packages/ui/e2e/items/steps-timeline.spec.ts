import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, dir?: "rtl", props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "steps-timeline", show: "block" }, { dir, props });

/** For each step: how far its line is filled, and where it begins and ends, in the window. */
const fills = (page: Page) =>
  page.locator("ol > li > [aria-hidden]").evaluateAll((lines) =>
    lines.map((line) => {
      const { top, bottom } = line.getBoundingClientRect();
      return { top, bottom, filled: line.firstElementChild?.getBoundingClientRect().top ?? 0 };
    }),
  );

test("the line is filled down to where people read, without a script", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  for (const y of [0, 400, 900, 1500, 5000]) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    for (const { top, bottom, filled } of await fills(page)) {
      const wanted = Math.min(Math.max(0.6 * 800, top), bottom);
      expect(Math.abs(filled - wanted), `at ${y}`).toBeLessThan(1.5);
    }
  }
});

test("with reduced motion the line is whole from the start", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const line = page.locator("ol > li > [aria-hidden]").last();
  await expect(line.locator("span")).toBeHidden();
  const [ground, brand] = await line.evaluate((one) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.background = "var(--primary)";
    return [one, probe].map((each) => getComputedStyle(each).backgroundColor);
  });
  expect(ground).toBe(brand);
});

test("the second part begins at the sixth of twelve columns, as in Services List and Statement Hero", {
  tag,
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const title = await page.getByRole("heading", { level: 2 }).boundingBox();
  const other = await page.getByRole("heading", { level: 3 }).first().boundingBox();
  // Twelve columns of 1152 px, with 32 between them.
  expect((other?.x ?? 0) - (title?.x ?? 0)).toBeCloseTo((5 * (1152 + 32)) / 12, 0);
});

test("without an end the line stops at the last dot", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, undefined, { end: null });
    const [line, step] = await page
      .locator("ol > li")
      .last()
      .evaluate((last) =>
        [last.querySelector("[aria-hidden]"), last].map(
          (one) => one?.getBoundingClientRect().height ?? 0,
        ),
      );
    expect(line, `${width} px`).toBe(14);
    const words = await page.getByText("We look after it").boundingBox();
    const box = await page.locator("ol").boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(
      (words?.y ?? 0) + (words?.height ?? 0),
      0,
    );
    expect(step).toBeGreaterThan(14);
  }
});

test("the line and the bars come on paper", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  // Without this a browser leaves out every ground.
  const drawn = await page
    .locator("ol > li > [aria-hidden], ol [style*='--share'], ol [style*='--share'] > span")
    .evaluateAll((all) => all.map((one) => getComputedStyle(one).printColorAdjust));
  expect(drawn).toEqual(Array(15).fill("exact"));
});

test("the bars are to scale, and begin where people begin to read", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const dir of [undefined, "rtl"] as const) {
    await open(page, dir);
    const shares = await page.locator("ol [style*='--share']").evaluateAll(
      (bars, isTurned) =>
        bars.map((bar) => {
          const whole = bar.getBoundingClientRect();
          const part = bar.firstElementChild?.getBoundingClientRect() ?? whole;
          const from = isTurned ? whole.right - part.right : part.left - whole.left;
          return [from, part.width].map((one) =>
            Math.abs(Math.round((one / whole.width) * 180) / 10),
          );
        }),
      dir === "rtl",
    );
    // In months, of 18.
    expect(shares).toEqual([
      [0, 1],
      [1, 2],
      [3, 5],
      [8, 3],
      [11, 7],
    ]);
  }
});

test("the time stays in sight beside a step that is higher than the window", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await open(page);
  const time = page.getByText("Months 4 to 8");
  const title = page.getByRole("heading", { name: "Soil, stone and walls" });
  await title.evaluate((one) => {
    window.scrollTo({ top: one.getBoundingClientRect().top + scrollY + 200, behavior: "instant" });
  });
  await expect(title).not.toBeInViewport();
  // The words lie a little lower in their line in one engine than in another.
  const top = (await time.boundingBox())?.y ?? 0;
  expect(top).toBeGreaterThan(30);
  expect(top).toBeLessThan(40);
});
