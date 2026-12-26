import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, dir?: "rtl") =>
  openPiece(page, { id: "steps-timeline", show: "block" }, { dir });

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
