import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

// What useReveal promises to every effect that plays when it is seen, shown with Split Text.
const { open } = effectPage("reveal");

/** How many pieces can't be seen. */
const hidden = (root: Locator) =>
  root.evaluate(
    (el) =>
      [...el.querySelectorAll("[data-split-text-copy] span")].filter((piece) => {
        const { opacity, visibility } = getComputedStyle(piece);
        return Number(opacity) < 0.99 || visibility === "hidden";
      }).length,
  );

/** Keeps every state a reveal goes through from now on in `window.states`. */
const record = (root: Locator) =>
  root.evaluate((el) => {
    const states: string[] = [];
    Object.assign(window, { states });
    new MutationObserver(() => states.push(el.getAttribute("data-reveal") ?? "auto")).observe(el, {
      attributeFilter: ["data-reveal"],
    });
  });
const recorded = (page: Page) =>
  page.evaluate(() => (window as unknown as { states: string[] }).states);

test("on screen, nothing starts again when the page hydrates", async ({ page }) => {
  await page.addInitScript(() => {
    const clock: { at: number; hydrated: boolean }[] = [];
    Object.assign(window, { clock });
    const look = () => {
      const [animation] = document.querySelector("[data-split-text-letter]")?.getAnimations() ?? [];
      const hydrated = document.documentElement.hasAttribute("data-hydrated");
      if (animation) clock.push({ at: Number(animation.currentTime), hydrated });
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await open(page, "Top", { hydrate: 300 });
  await expect(page.locator("[data-glowyx-split-text]")).toHaveAttribute("data-reveal", "done");
  const clock = await page.evaluate(
    () => (window as unknown as { clock: { at: number; hydrated: boolean }[] }).clock,
  );
  expect(clock.filter(({ hydrated }) => !hydrated).length).toBeGreaterThan(0);
  expect(clock.filter(({ hydrated }) => hydrated).length).toBeGreaterThan(0);
  expect(clock.filter(({ at }, i) => at < (clock[i - 1]?.at ?? 0))).toEqual([]);
});

test("below the fold it is held, plays from its start when it is seen, and stays", async ({
  page,
}) => {
  await open(page, "Below");
  for (const id of ["once", "again", "inside"]) {
    await expect(page.getByTestId(id)).toHaveAttribute("data-reveal", "armed");
  }
  const root = page.getByTestId("once");
  // Read in the first frame that it plays in.
  const began = await root.evaluate(async (el) => {
    el.scrollIntoView({ block: "center" });
    while (el.getAttribute("data-reveal") !== "playing") await new Promise(requestAnimationFrame);
    const [animation] = el.querySelector("[data-split-text-letter]")?.getAnimations() ?? [];
    return {
      at: Number(animation?.currentTime),
      delay: Number(animation?.effect?.getComputedTiming().delay),
    };
  });
  expect(began.delay).toBe(150);
  expect(began.at).toBeLessThan(150);
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await hidden(root)).toBe(0);

  await record(root);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await root.evaluate((el) => {
    el.scrollIntoView({ block: "center" });
    // As a tab panel does: CSS would start an animation again that is still in the styles.
    el.style.display = "none";
    el.getBoundingClientRect();
    el.style.display = "";
  });
  await page.waitForTimeout(300);
  expect(await recorded(page)).toEqual([]);
  expect(await hidden(root)).toBe(0);
});

test("with replay it plays each time it comes back", async ({ page }) => {
  await open(page, "Below");
  const root = page.getByTestId("again");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await record(root);
  for (let i = 0; i < 2; i++) {
    await root.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(root).toHaveAttribute("data-reveal", /playing|done/);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(root).toHaveAttribute("data-reveal", "armed");
  }
  // On a slow machine it may get to its end in between.
  expect((await recorded(page)).filter((state) => state !== "done")).toEqual([
    "playing",
    "armed",
    "playing",
    "armed",
  ]);
});

for (const [role, name] of [
  ["link", "Read the story"],
  ["button", "Start now"],
] as const) {
  test(`a Tab to a ${role} below the fold shows all of its text at once`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit" && role === "link", "Safari's Tab skips links");
    await open(page, "Controls");
    const control = page.getByRole(role, { name, exact: true });
    const root = control.locator("[data-glowyx-split-text]");
    await expect(root).toHaveAttribute("data-reveal", "armed");
    await page
      .getByRole("button", { name: `Before the ${role}` })
      .evaluate((el) => el.focus({ preventScroll: true }));
    await control.evaluate((el) => {
      const shown = new Promise<number>((resolve) => {
        el.addEventListener("focusin", () => {
          let frames = 0;
          const look = () => {
            frames++;
            const pieces = [...el.querySelectorAll("[data-split-text-copy] span")];
            const waiting = pieces.some((piece) => {
              const { opacity, visibility } = getComputedStyle(piece);
              return Number(opacity) < 0.99 || visibility === "hidden";
            });
            if (waiting) requestAnimationFrame(look);
            else resolve(frames);
          };
          requestAnimationFrame(look);
        });
      });
      Object.assign(window, { shown });
    });
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    // In frames, not milliseconds: a busy machine draws few of them. The reveal itself takes 3 seconds.
    expect(
      await page.evaluate(() => (window as unknown as { shown: Promise<number> }).shown),
    ).toBeLessThanOrEqual(3);
    await expect(root).toHaveAttribute("data-reveal", "done");
  });
}

test("a mouse click cuts nothing short", async ({ page }) => {
  await open(page, "Controls");
  const button = page.getByRole("button", { name: "Start now", exact: true });
  const root = button.locator("[data-glowyx-split-text]");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await button.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(root).toHaveAttribute("data-reveal", "playing");
  await button.click();
  await expect(root).toHaveAttribute("data-reveal", "playing");
});

test("shows everything where there is no IntersectionObserver", async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, "IntersectionObserver"));
  await open(page, "Below");
  await page.waitForTimeout(2000);
  await expect(page.locator("[data-reveal=armed]")).toHaveCount(0);
  expect(await hidden(page.locator("main"))).toBe(0);
});

test("prints what nobody has scrolled to yet", async ({ page }) => {
  await open(page, "Below");
  await expect(page.locator("[data-reveal=armed]")).toHaveCount(3);
  expect(await hidden(page.locator("main"))).toBeGreaterThan(0);
  await page.emulateMedia({ media: "print" });
  expect(await hidden(page.locator("main"))).toBe(0);
});

test("inside a panel it waits for the panel to scroll", async ({ page }) => {
  await open(page, "Below");
  const root = page.getByTestId("inside");
  const panel = page.getByTestId("panel");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await panel.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await panel.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await hidden(root)).toBe(0);
});

test("a headline counts as painted at first paint", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "measured where the entry names its element");
  await open(page, "Top");
  await page.waitForTimeout(500);
  const found = await page.evaluate(
    () =>
      new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const [first] = performance.getEntriesByName("first-contentful-paint");
          const last = list.getEntries().at(-1) as
            | (PerformanceEntry & { element?: Element })
            | undefined;
          resolve({
            headline: Boolean(last?.element?.closest("[data-glowyx-split-text]")),
            late: Number(last?.startTime) - Number(first?.startTime),
          });
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
  expect(found).toEqual({ headline: true, late: 0 });
});
