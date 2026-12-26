import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("scroll-story");
testEffectPage("scroll-story", open, { scene: "Beside" });

test.use({ viewport: { width: 1000, height: 600 } });

const frames = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
  });
const jump = async (page: Page, top: number) => {
  await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
  await frames(page);
};
const told = (page: Page) => page.evaluate(() => window.told ?? []);
const forget = (page: Page) =>
  page.evaluate(() => {
    window.told = [];
  });
const current = (page: Page) =>
  page
    .locator("[aria-current=step]")
    .evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.value));

test("tall and short steps each become current once on the way down, and back up", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside");
  expect(await current(page)).toEqual(["a"]);
  // As a wheel does it, in steps that no short step falls through.
  for (let top = 0; top <= 2600; top += 90) {
    await jump(page, top);
    expect(await current(page)).toHaveLength(1);
  }
  expect(await told(page)).toEqual(["b scroll", "c scroll", "d scroll", "e scroll"]);
  await forget(page);
  for (let top = 2600; top >= 0; top -= 90) await jump(page, top);
  expect(await told(page)).toEqual(["d scroll", "c scroll", "b scroll", "a scroll"]);
});

test("landing in the middle visits nothing between", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Beside");
  // The top of d is at 300 + 160 + 24 + 900 + 3 × 200.
  await jump(page, 1984 - 250);
  expect(await told(page)).toEqual(["d scroll"]);
  await expect(page.getByTestId("stage")).toHaveText("d 3");
});

test("a page that opens in the middle shows the right step at once", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside", { hydrate: 700 });
  await expect(page.getByTestId("stage")).toHaveText("a 0");
  await page.evaluate(() => scrollTo({ top: 900, behavior: "instant" }));
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.getByTestId("stage")).toHaveText("c 2");
  expect(await told(page)).toEqual(["c scroll"]);
});

test("the last step is reached at the very end of the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "AtTheEnd");
  await jump(page, 9999);
  expect(await current(page)).toEqual(["e"]);
});

test("the picture stays while the steps go by", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Beside");
  const top = () =>
    page.getByTestId("stage").evaluate((el) => Math.round(el.getBoundingClientRect().top));
  for (const at of [400, 900, 1500]) {
    await jump(page, at);
    expect(await top()).toBe(32);
  }
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-inset-top", "50px"),
  );
  await jump(page, 1000);
  expect(await top()).toBe(82);
});

test("a value from outside scrolls to its step and visits none between", {
  tag: "@engines",
}, async ({ page }) => {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    await page.emulateMedia({ reducedMotion });
    await open(page, "Held");
    await page.getByRole("button", { name: "To d" }).click();
    if (reducedMotion === "reduce") {
      await frames(page);
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(1600);
    }
    const top = () =>
      page.getByTestId("step-d").evaluate((el) => Math.round(el.getBoundingClientRect().top));
    // On the line, in the middle of 600 px.
    await expect.poll(top).toBe(299);
    await frames(page);
    expect(await current(page)).toEqual(["d"]);
    expect(await told(page)).toEqual([]);
    // From there the scrolling says it again.
    await jump(page, 0);
    expect(await told(page)).toEqual(["a scroll"]);
    await forget(page);
  }
});

test("a value from outside leads back to a step that was read before", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Held");
  for (const name of ["d", "a", "d"]) {
    await page.getByRole("button", { name: `To ${name}` }).click();
    const step = page.getByTestId(`step-${name}`);
    await expect
      .poll(() => step.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBe(299);
    await frames(page);
    expect(await current(page)).toEqual([name]);
  }
  expect(await told(page)).toEqual([]);
});

test("another value on the way visits no step between either", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Held");
  await page.getByRole("button", { name: "To d" }).click();
  await page.waitForFunction(() => scrollY > 700);
  await page.getByRole("button", { name: "To a" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
  await frames(page);
  expect(await current(page)).toEqual(["a"]);
  expect(await told(page)).toEqual([]);
});

test("somebody who stops the way to a step reads the one that is there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Held");
  await page.mouse.move(300, 300);
  await page.getByRole("button", { name: "To d" }).click();
  await page.waitForFunction(() => scrollY > 300);
  await page.mouse.wheel(0, -40);
  // Whichever that is: how far it has come by then is up to the browser.
  const atLine = () =>
    page.locator("[data-scroll-story-step]").evaluateAll((all) =>
      all
        .filter((el) => el.getBoundingClientRect().top <= 301)
        .map((el) => (el as HTMLElement).dataset.value)
        .slice(-1),
    );
  await expect
    .poll(async () => (await current(page)).join() === (await atLine()).join())
    .toBe(true);
  await frames(page);
  expect(await current(page)).toEqual(await atLine());
});

test("a link that is reached by Tab makes its step the current one", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside");
  await page.getByRole("link", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Port b" })).toBeFocused();
  await expect.poll(() => current(page)).toEqual(["b"]);
  await page.keyboard.press("Tab");
  await expect.poll(() => current(page)).toEqual(["c"]);
  await frames(page);
  expect(await current(page)).toEqual(["c"]);
  expect(await told(page)).toEqual(["b focus", "c focus"]);
});

test("on a narrow screen every step has a picture of its own", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "Beside");
  await expect(page.getByTestId("stage")).toBeHidden();
  const pictures = page.locator("[data-picture]:visible");
  await expect(pictures).toHaveText(["a 0", "b 1", "c 2", "d 3", "e 4"]);
  // What isn't seen isn't drawn.
  await expect(page.locator("[data-picture]")).toHaveCount(5);
  await jump(page, 1200);
  await expect(pictures).toHaveText(["a 0", "b 1", "c 2", "d 3", "e 4"]);
  await page.setViewportSize({ width: 1000, height: 600 });
  await expect(page.locator("[data-picture]")).toHaveCount(1);
  await expect(page.getByTestId("stage")).toBeVisible();
});

test("on a narrow screen the picture can stay at the top", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "Sticky");
  await jump(page, 900);
  await expect(page.locator("[data-picture]")).toHaveCount(1);
  expect(
    await page.getByTestId("stage").evaluate((el) => Math.round(el.getBoundingClientRect().top)),
  ).toBe(0);
});

test("a picture that stays above changes before it covers the step", { tag: "@engines" }, async ({
  page,
}) => {
  // The picture is 122 px high, which is more than half of it.
  await page.setViewportSize({ width: 390, height: 220 });
  await open(page, "Sticky");
  const bottom = await page
    .getByTestId("stage")
    .evaluate((el) => el.getBoundingClientRect().height);
  for (const name of ["b", "c", "d", "e"]) {
    const step = page.getByTestId(`step-${name}`);
    const top = await step.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    // Its first line can still be read below the picture.
    await jump(page, top - bottom - 24);
    expect(await current(page)).toEqual([name]);
  }
});

test("a word without an end breaks", { tag: "@engines" }, async ({ page }) => {
  for (const width of [320, 1000]) {
    await page.setViewportSize({ width, height: 600 });
    await open(page, "LongWord");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("a picture is on paper too, which is narrow", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Beside");
  await expect(page.locator("[data-picture]")).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  // Looked at before a script can hear of it, as there is none while the page is printed.
  const display = await page.locator("[data-glowyx-scroll-story]").evaluate((el) => {
    (el as HTMLElement).style.width = "600px";
    return getComputedStyle(el.querySelector("[data-scroll-story-stage]") as Element).display;
  });
  expect(display).toBe("block");
});

test("behind the steps the picture fills the width", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Behind");
  await jump(page, 900);
  const box = await page.getByTestId("stage").boundingBox();
  expect(box).toEqual({ x: 0, y: 0, width: 1000, height: 700 });
});

test("nothing jumps when the script comes", { tag: "@engines" }, async ({ page }) => {
  for (const width of [320, 1000]) {
    await page.setViewportSize({ width, height: 600 });
    await open(page, "Beside", { hydrate: 600 });
    const boxes = () =>
      page.locator("[data-scroll-story-step], [data-scroll-story-stage]").evaluateAll((all) =>
        all.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }),
      );
    const before = await boxes();
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await frames(page);
    expect(await boxes(), `${width}`).toEqual(before);
  }
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("the text reads through, with the first picture or all of them", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Beside", { hydrate: "never" });
    await expect(page.locator("[data-picture]:visible")).toHaveText(["a 0"]);
    await expect(page.locator("[data-scroll-story-step]:visible")).toHaveCount(5);
    await page.setViewportSize({ width: 390, height: 700 });
    await expect(page.locator("[data-picture]:visible")).toHaveCount(5);
  });
});
