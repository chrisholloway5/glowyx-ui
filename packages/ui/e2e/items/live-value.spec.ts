import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("live-value");

const NOW = "2026-12-24T13:00:20Z";
const live = (page: Page) => page.locator("[data-slot=live-value]");
const tint = (page: Page) =>
  page
    .locator("[data-slot=live-value-figure]")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
/** Where the words on both sides begin and end. */
const neighbours = (page: Page) =>
  page.evaluate(() =>
    ["before", "after"].map((id) => {
      const { left, right } = (document.getElementById(id) as HTMLElement).getBoundingClientRect();
      return [Math.round(left * 10), Math.round(right * 10)];
    }),
  );
const clear = "rgba(0, 0, 0, 0)";

test("a hundred that change thirty times a second neither flash nor speak", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Storm");
  const { turns, updates, frames } = await page.evaluate(
    () =>
      new Promise<{ turns: number; updates: number; frames: number }>((resolve) => {
        const counts = new Map<Node, number>();
        let updates = 0;
        let frames = 0;
        const observer = new MutationObserver((all) => {
          for (const { type, target } of all) {
            if (type === "attributes") counts.set(target, (counts.get(target) ?? 0) + 1);
            else updates += 1;
          }
        });
        observer.observe(document.body, {
          subtree: true,
          attributeFilter: ["data-state"],
          characterData: true,
        });
        const began = performance.now();
        const frame = () => {
          frames += 1;
          if (performance.now() - began < 3000) requestAnimationFrame(frame);
          else resolve({ turns: Math.max(...counts.values()), updates, frames });
        };
        requestAnimationFrame(frame);
      }),
  );
  test.info().annotations.push({ type: "frames in 3 s", description: `${frames}, ${updates}` });
  // They do change, and each turns its colour at most every 350 ms.
  expect(updates).toBeGreaterThan(300);
  expect(turns).toBeLessThanOrEqual(10);
  expect(await page.locator("[aria-live], [role=status], [role=alert]").count()).toBe(0);
});

test.describe("at a time that stands still", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(NOW);
  });

  test("moves nothing beside it: shorter, with an arrow, old or gone", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Row", { hydrate: "never" });
    const sent = await neighbours(page);
    await open(page, "Row");
    expect(await neighbours(page)).toEqual(sent);

    await page.getByRole("button", { name: "to 999" }).click();
    await expect(live(page)).toHaveAttribute("data-state", "down");
    await expect(live(page).locator("[data-slot=live-value-arrow]")).toBeVisible();
    expect(await neighbours(page)).toEqual(sent);

    await page.getByRole("button", { name: "to null" }).click();
    await expect(live(page)).toContainText("\u2013");
    expect(await neighbours(page)).toEqual(sent);

    await page.getByRole("button", { name: "to 1001" }).click();
    await page.clock.setFixedTime("2026-12-24T13:05:00Z");
    // What a tab does that is looked at again.
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(live(page)).toHaveAttribute("data-stale");
    await expect(live(page).locator("[data-slot=live-value-clock]")).toBeVisible();
    expect(await neighbours(page)).toEqual(sent);
  });

  test("a tint comes behind it, makes nothing scroll, and goes", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Tight");
    expect(await tint(page)).toBe(clear);
    await page.getByRole("button").click();
    await expect(live(page)).toHaveAttribute("data-state", "up");
    await expect.poll(() => tint(page)).not.toBe(clear);
    const spills = await page
      .locator("#box")
      .evaluate((box) => [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight]);
    expect(spills).toEqual([0, 0]);
    await page.clock.setFixedTime("2026-12-24T13:00:30Z");
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(live(page)).toHaveAttribute("data-state", "still");
    await expect.poll(() => tint(page)).toBe(clear);
  });

  test("comes and goes without a fade under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "Flash");
    await page.getByRole("button", { name: "to 1001" }).click();
    await expect(live(page)).toHaveAttribute("data-state", "up");
    const running = await live(page).evaluate((el) => el.getAnimations({ subtree: true }).length);
    expect(running).toBe(0);
    expect(await tint(page)).not.toBe(clear);
  });

  test.describe("in forced colours", () => {
    test.use({ contextOptions: { forcedColors: "active" } });
    test("the tint is a line", async ({ page }) => {
      await open(page, "Flash");
      const line = () =>
        page
          .locator("[data-slot=live-value-figure]")
          .evaluate((el) => getComputedStyle(el).outlineStyle);
      expect(await line()).toBe("none");
      await page.getByRole("button", { name: "to 1001" }).click();
      expect(await line()).toBe("solid");
    });
  });
});
