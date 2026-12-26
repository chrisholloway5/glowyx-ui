import { expect, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("curtain-reveal");

testEffectPage("curtain-reveal", open, { scene: "Deep" });

test.use({ viewport: { width: 700, height: 700 } });

/** Scrolls there at once, if anywhere, and waits until the script has looked. */
const jump = (page: Page, top?: number) =>
  page.evaluate(async (top) => {
    if (top !== undefined) scrollTo({ top, behavior: "instant" });
    for (let i = 0; i < 3; i++) await new Promise((done) => requestAnimationFrame(done));
  }, top);

/** The lower edge of the front, and both of the back, as they stand in the window. */
const places = (page: Page) =>
  page.evaluate(() => {
    const at = (id: string) =>
      document.querySelector(`[data-testid=${id}]`)?.getBoundingClientRect() ?? new DOMRect();
    return [at("front").bottom, at("back").top, at("back").bottom].map(Math.round);
  });
const scrolled = (page: Page) => page.evaluate(() => Math.round(scrollY));

/** Whether a link can be seen whole: in the window, and nothing lies on it. */
const seen = (page: Page, name: string) =>
  page.getByRole("link", { name }).evaluate((link) => {
    const { left, right, top, bottom } = link.getBoundingClientRect();
    return [top + 1, bottom - 1].every((y) =>
      [left + 2, right - 2].every((x) => document.elementFromPoint(x, y) === link),
    );
  });

/** The heights at which the back shows through at the left edge, the middle and the right edge. */
async function redness(page: Page) {
  const { at, height } = await picture(page, { x: 0, y: 0, width: 700, height: 700 });
  const isRed = (x: number, y: number) => {
    const [r = 0, g = 0, b = 0] = at(x, y);
    return r > 120 && g < 90 && b < 90;
  };
  return [2, 350, 697].map((x) => {
    let from = 0;
    while (from < height && !isRed(x, from)) from++;
    return from;
  });
}

test("waits at the lower edge of the window, and is uncovered as the front goes by", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Footer");
  // The front is 1500 high, and the back lies 40 below it for the round corners.
  await jump(page, 900);
  expect(await places(page)).toEqual([600, 400, 700]);
  await jump(page, 1000);
  expect(await places(page)).toEqual([500, 400, 700]);
  await jump(page, 5000);
  expect(await scrolled(page)).toBe(1060);
  expect(await places(page)).toEqual([440, 400, 700]);
  // The corners of the front show the back and not the page.
  const [left = 0, middle = 0, right = 0] = await redness(page);
  expect(middle).toBeGreaterThanOrEqual(438);
  expect(left).toBeLessThan(418);
  expect(right).toBeLessThan(418);
});

test("the back never shows through the front", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Footer");
  for (const top of [0, 500, 760, 850, 960]) {
    await jump(page, top);
    const [foot = 0] = await places(page);
    expect((await redness(page))[1]).toBeGreaterThanOrEqual(Math.min(700, foot - 1));
  }
});

test("is held without a script, whatever its height", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Footer", { hydrate: "never" });
  await jump(page, 900);
  expect(await places(page)).toEqual([600, 400, 700]);
  await open(page, "TallFooter", { hydrate: "never" });
  await jump(page, 1000);
  expect(await places(page)).toEqual([500, 0, 1200]);
});

test("one that is higher than the window can be read from its first line to its last", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "TallFooter");
  await jump(page, 1100);
  expect(await places(page)).toEqual([400, 0, 1200]);
  await jump(page, 1460);
  expect(await places(page)).toEqual([40, 0, 1200]);
  expect(await seen(page, "First of the back")).toBe(true);
  await jump(page, 5000);
  expect(await places(page)).toEqual([-460, -500, 700]);
  expect(await seen(page, "Last of the back")).toBe(true);
});

test("the front slides over a title, which leaves once nobody sees it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Title");
  const top = () => places(page).then(([, top]) => top);
  await jump(page, 250);
  expect(await top()).toBe(0);
  const [, middle] = await redness(page);
  expect(middle).toBe(0);
  // 400, less the 40 of the corners, less 250.
  const front = page.getByTestId("front");
  expect(await front.evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(110);
  await jump(page, 1000);
  await expect(page.getByTestId("back")).toHaveAttribute("data-held", "no");
  expect(await top()).toBe(-1000);
  await jump(page, 200);
  expect(await top()).toBe(0);
});

test("a title that is higher than the window can be read to its end", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "TallTitle");
  await jump(page, 300);
  expect((await places(page)).slice(1)).toEqual([-300, 900]);
  await jump(page, 500);
  expect(await seen(page, "Last of the back")).toBe(true);
  await jump(page, 800);
  expect((await places(page)).slice(1)).toEqual([-500, 700]);
});

for (const [scene, end] of [
  ["Footer", 1060],
  ["TallFooter", 1460],
] as const) {
  test(`Tab from the last link of the front shows the first of the back (${scene})`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    await page.getByRole("link", { name: "Last of the page" }).focus();
    await jump(page);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "First of the back" })).toBeFocused();
    await expect.poll(() => seen(page, "First of the back")).toBe(true);
    expect(await scrolled(page)).toBeLessThanOrEqual(end);
    await page.keyboard.press("Tab");
    await expect.poll(() => seen(page, "Last of the back")).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => seen(page, "First of the back")).toBe(true);
  });
}

for (const scene of ["Title", "TallTitle"]) {
  test(`Shift+Tab from the front brings a covered title back (${scene})`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    const height = scene === "Title" ? 400 : 1200;
    await jump(page, height - 150);
    await page.getByRole("link", { name: "To the back" }).focus();
    await jump(page, height - 150);
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("link", { name: "Last of the back" })).toBeFocused();
    await expect.poll(() => seen(page, "Last of the back")).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => seen(page, "First of the back")).toBe(true);
  });
}

test("a link to the back leads to it, with a script, before it and by a router", {
  tag: "@engines",
}, async ({ page }) => {
  for (const hydrate of ["never", "now"] as const) {
    await open(page, "Footer", { hydrate });
    await page.getByRole("link", { name: "To the back" }).click();
    await expect.poll(() => scrolled(page)).toBe(1060);
    // Again, now that the address has it already.
    await jump(page, 0);
    await page.getByRole("link", { name: "To the back" }).click();
    await expect.poll(() => scrolled(page)).toBe(1060);
    await jump(page, 0);
    await page.getByRole("link", { name: "To its last line" }).click();
    await expect.poll(() => seen(page, "Last of the back")).toBe(true);
  }
  await open(page, "Footer");
  const toBack = page.getByRole("button", { name: "By script" });
  // Far from the back, shortly before it can be seen, and when some of it can.
  for (const top of [500, 640, 800]) {
    await jump(page, top);
    await toBack.click();
    await expect.poll(() => scrolled(page)).toBe(1060);
  }
});

test("a link leads back to a title that is partly covered", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Title");
  for (const top of [200, 420]) {
    await jump(page, top);
    await page.getByRole("link", { name: "To the back" }).click();
    await expect.poll(() => scrolled(page)).toBe(0);
  }
});

test("nothing in the back runs while it is covered", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Lively");
  const light = page.getByTestId("light");
  await expect(light).toHaveAttribute("data-paused", "");
  await jump(page, 1060);
  await expect(light).not.toHaveAttribute("data-paused");
  await jump(page, 0);
  await expect(light).toHaveAttribute("data-paused", "");
});

test("depth ends where the back is free, and makes the page no longer", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Deep");
  const look = () =>
    page.getByTestId("back").evaluate((back) => {
      const { transform } = getComputedStyle(back);
      const shade = back.querySelector("[data-curtain-reveal-shade]");
      return [
        transform === "none" ? 0 : Math.round(new DOMMatrix(transform).f),
        Math.round(Number(shade && getComputedStyle(shade).opacity) * 100) / 100,
      ];
    });
  // 12 % of 300.
  await expect.poll(look).toEqual([36, 0.4]);
  // Half of the back's 300 are uncovered here.
  await jump(page, 910);
  await expect.poll(look).toEqual([18, 0.2]);
  await jump(page, 5000);
  expect(await scrolled(page)).toBe(1060);
  await expect.poll(look).toEqual([0, 0]);
  await open(page, "DeepTitle");
  await expect.poll(look).toEqual([0, 0]);
  await jump(page, 200);
  await expect.poll(look).toEqual([-24, 0.2]);
});

test("reduced motion holds the back and leaves out the depth", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Deep");
  await jump(page, 900);
  expect(await places(page)).toEqual([600, 400, 700]);
  await expect(page.locator("[data-curtain-reveal-shade]")).toHaveCSS("opacity", "0");
});

test("the two follow each other on paper", async ({ page }) => {
  await open(page, "Deep");
  await page.emulateMedia({ media: "print" });
  const back = page.getByTestId("back");
  await expect(back).toHaveCSS("position", "relative");
  const [foot = 0, top = 0] = await places(page);
  expect(top).toBe(foot);
});

test("goes on with the page when more comes after it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Between");
  await jump(page, 1160);
  expect(await places(page)).toEqual([340, 300, 600]);
  // A bar at the top of the page keeps its place.
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-inset-top", "50px"),
  );
  await jump(page, 0);
  await page.getByRole("link", { name: "To the back" }).click();
  await jump(page);
  expect((await places(page))[1]).toBe(50);
});

test("what opens in the back grows downwards, and leaves what was pressed in its place", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Opens");
  const button = page.getByRole("button", { name: "Opening hours" });
  const top = () => button.evaluate((el) => Math.round(el.getBoundingClientRect().top));
  // Uncovered in part, and whole.
  for (const y of [960, 1100]) {
    await jump(page, y);
    const before = [await top(), await scrolled(page)];
    await button.click();
    await jump(page);
    expect([await top(), await scrolled(page)]).toEqual(before);
    await button.click();
    await jump(page);
    expect([await top(), await scrolled(page)]).toEqual(before);
  }
  await button.click();
  await jump(page, 5000);
  // The 200 that came, and the last line at the edge of the window.
  expect(await scrolled(page)).toBe(1300);
  expect((await places(page))[2]).toBe(700);
  // Covered since, it waits at the lower edge again.
  await jump(page, 0);
  await jump(page, 1000);
  expect((await places(page))[2]).toBe(700);
});

test("waits at the lower edge of a box that scrolls", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Boxed");
  const box = page.getByRole("region", { name: "Box" });
  await box.evaluate((el) => el.scrollTo({ top: 1100, behavior: "instant" }));
  await jump(page);
  expect(await places(page)).toEqual([400, 300, 500]);
  await box.evaluate((el) => el.scrollTo({ top: 5000, behavior: "instant" }));
  await jump(page);
  expect(await places(page)).toEqual([340, 300, 500]);
});

test("nothing jumps when the script comes to a page that is scrolled", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Footer", { hydrate: 1000 });
  await jump(page, 900);
  const before = [...(await places(page)), await scrolled(page)];
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.getByTestId("back")).toHaveAttribute("data-held", "yes");
  expect([...(await places(page)), await scrolled(page)]).toEqual(before);
});
