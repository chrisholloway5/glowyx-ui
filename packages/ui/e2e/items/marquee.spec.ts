import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

// Playwright hides Chromium's scrollbars. Here the row's own is part of what is tested.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const { open } = itemPage("marquee");
testEffectPage("marquee", open, { scene: "Links", continuous: true });

/** How far the first group is past the place where it rests, in pixels, and the clock at that moment. */
const moved = (root: Locator) =>
  root.evaluate(async (el) => {
    await new Promise(requestAnimationFrame);
    const css = getComputedStyle(el);
    const row = el.getBoundingClientRect();
    const group = (el.querySelector("[data-marquee-group]") as Element).getBoundingClientRect();
    const px = Number.parseFloat;
    const by =
      css.direction === "rtl"
        ? group.right - (row.right - px(css.borderRightWidth) - px(css.paddingRight))
        : row.left + px(css.borderLeftWidth) + px(css.paddingLeft) - group.left;
    return { by, at: Number(document.timeline.currentTime), loop: group.width };
  });
/** Presses a button of the page, and says where the row and what follows it were before and after. */
const press = (page: Page, name: string) =>
  page.getByRole("button", { name }).evaluate(async (button) => {
    const root = document.querySelector("[data-glowyx-marquee]") as HTMLElement;
    const group = root.querySelector("[data-marquee-group]") as Element;
    const now = () => ({
      x: group.getBoundingClientRect().x,
      below: (root.nextElementSibling as Element).getBoundingClientRect().y,
    });
    await new Promise(requestAnimationFrame);
    const before = now();
    (button as HTMLElement).click();
    await Promise.resolve();
    const after = now();
    return { shift: Math.abs(after.x - before.x), drop: after.below - before.below };
  });
const running = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((one) => one.playState === "running").length,
  );
/** Scrolls to each item of the first group in turn, and names those that don't come fully into view. */
const unreachable = (root: Locator) =>
  root.evaluate((el) => {
    const row = el.getBoundingClientRect();
    return [...(el.querySelector("[data-marquee-group]") as Element).children].flatMap((item) => {
      item.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "instant" });
      const { left, right } = item.getBoundingClientRect();
      return left >= row.left && right <= row.right ? [] : [item.textContent];
    });
  });
/** Whether the focused element is a real item, wholly inside the row and the window, with room for its ring. */
const focused = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const el = document.activeElement as Element;
    const root = el.closest("[data-glowyx-marquee]");
    if (!root) return "outside";
    if (el.closest("[aria-hidden]")) return "in a copy";
    const [row, item] = [root.getBoundingClientRect(), el.getBoundingClientRect()];
    const inside =
      item.left >= row.left + 5 &&
      item.right <= row.right - 5 &&
      item.top >= 0 &&
      item.bottom <= innerHeight;
    return inside ? el.textContent : `cut off: ${el.textContent}`;
  });

test("goes 40 pixels a second", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Links");
  await page.waitForTimeout(800);
  const from = await moved(root);
  await page.waitForTimeout(1000);
  const to = await moved(root);
  const far = (to.by - from.by + from.loop) % from.loop;
  expect(Math.abs((far / (to.at - from.at)) * 1000 - 40)).toBeLessThan(1);
});

for (const [scene, dir] of [
  ["Words", "ltr"],
  ["Words", "rtl"],
  ["Bordered", "ltr"],
  ["Bordered", "rtl"],
] as const) {
  test(`pauses into a row to scroll by hand, and goes on from there: ${scene}, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const root = await open(page, scene, { dir });
    await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(20);
    const stop = await press(page, "Pause motion");
    // WebKit scrolls in whole pixels.
    expect(stop.shift).toBeLessThan(1.5);
    expect(stop.drop).toBe(0);
    expect(await running(root)).toBe(0);
    expect(await unreachable(root)).toEqual([]);

    await page.getByRole("button", { name: "Resume motion" }).focus();
    await page.keyboard.press("Tab");
    await expect(root).toBeFocused();
    await root.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
    await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
    await expect.poll(() => root.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(10);
    // The key scrolls smoothly: wait until it is done.
    await page.waitForTimeout(500);

    const go = await press(page, "Resume motion");
    expect(go.shift).toBeLessThan(1.5);
    expect(go.drop).toBe(0);
    const from = (await moved(root)).by;
    await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(from + 10);
  });
}

test("has a scrollbar while it is paused, and only then", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Links");
  const bar = () => root.evaluate((el) => (el as HTMLElement).offsetHeight - el.clientHeight);
  expect(await bar()).toBe(0);
  const height = await root.evaluate((el) => el.getBoundingClientRect().height);
  await press(page, "Pause motion");
  await expect(root).toHaveAttribute("data-still", "hand");
  expect(await root.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
  // Firefox draws its bar over the row on some systems, and then it takes no room.
  if (browserName !== "firefox") expect(await bar()).toBe(6);
});

test("can be scrolled by hand without script, and goes on from there with it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Links", { hydrate: "never" });
  expect(await unreachable(root)).toEqual([]);
  await root.evaluate((el) => el.scrollTo({ left: 130, behavior: "instant" }));
  await page.addScriptTag({ url: `${page.url()}.js` });
  await expect(root).not.toHaveAttribute("data-still");
  const { by } = await moved(root);
  expect(by).toBeGreaterThanOrEqual(129);
  expect(by).toBeLessThan(200);
});

test("stays still for somebody who tabbed into it before the script came", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Buttons", { hydrate: "never" });
  // Not a fixed number of times: without script Firefox stops at the row itself too.
  await expect(async () => {
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe("Ostrava");
  }).toPass({ intervals: [0] });
  await page.addScriptTag({ url: `${page.url()}.js` });
  await expect(root).not.toHaveAttribute("data-still");
  await page.waitForTimeout(300);
  expect(await running(root)).toBe(0);
  expect(await focused(page)).toBe("Ostrava");
  await page.getByRole("button", { name: "Turn" }).focus();
  await expect.poll(() => running(root)).toBe(1);
});

test("glides to a stop under the pointer, without a jump, and picks up again", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Links");
  await page.waitForTimeout(800);
  const path = root.evaluate(async (el) => {
    const group = el.querySelector("[data-marquee-group]") as Element;
    await new Promise((done) => el.addEventListener("pointerenter", done, { once: true }));
    const found = [group.getBoundingClientRect().x];
    for (let after = 0; after < 10; ) {
      await new Promise(requestAnimationFrame);
      found.push(group.getBoundingClientRect().x);
      if (el.hasAttribute("data-paused")) after++;
    }
    return found;
  });
  const box = await root.boundingBox();
  if (!box) throw new Error("The row has no box");
  await page.mouse.move(box.x + 300, box.y + box.height / 2);
  const steps = (await path).slice(1).map((x, i, all) => (i ? (all[i - 1] ?? 0) : x) - x);
  const loop = (await moved(root)).loop;
  // The end of a loop starts the group again on the right.
  const forward = steps.map((step) => (step < -loop / 2 ? step + loop : step));
  expect(Math.min(...forward)).toBeGreaterThan(-0.1);
  const far = forward.reduce((sum, step) => sum + step, 0);
  expect(far).toBeGreaterThan(3);
  expect(far).toBeLessThan(25);
  await page.mouse.move(0, 0);
  await expect.poll(() => running(root)).toBe(1);
});

for (const way of ["its button", "the page behind it"]) {
  test(`runs again after a dialog from one of its items is closed with ${way}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Dialogs");
    const box = await root.boundingBox();
    if (!box) throw new Error("The row has no box");
    await page.mouse.move(box.x + 300, box.y + box.height / 2);
    await expect(root).toHaveAttribute("data-paused", "");
    await root.locator("[data-marquee-group]:not([aria-hidden]) button").nth(2).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    if (way === "its button") await dialog.getByRole("button").click();
    else await page.mouse.click(20, 600);
    await expect(dialog).toHaveCount(0);
    await page.mouse.move(40, 620, { steps: 4 });
    await expect.poll(() => running(root)).toBe(1);
  });
}

for (const [scene, scale, dir] of [
  ["Larger", 1.5, "ltr"],
  ["Larger", 1.5, "rtl"],
  ["Smaller", 0.5, "ltr"],
] as const) {
  test(`fills the row and pauses on the spot in a parent at scale ${scale}, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, scene, { dir });
    await expect(root).not.toHaveAttribute("data-still");
    /** Goes to a part of the loop, and says how much of the row's far end is empty there. */
    const empty = (part: number) =>
      root.evaluate(async (el, part) => {
        const [clock] = el.getAnimations({ subtree: true });
        if (!clock) throw new Error("Nothing moves");
        clock.currentTime = part * 60_000;
        await new Promise(requestAnimationFrame);
        const row = el.getBoundingClientRect();
        const last = [...el.querySelectorAll("[data-marquee-group]")].at(-1) as Element;
        const end = last.getBoundingClientRect();
        return getComputedStyle(el).direction === "rtl"
          ? end.left - row.left
          : row.right - end.right;
      }, part);
    expect(await empty(0.95)).toBeLessThan(1);
    await empty(0.6);
    // In the row's own pixels, because WebKit scrolls in whole ones.
    expect((await press(page, "Pause motion")).shift / scale).toBeLessThan(1.5);
    const { by, loop } = await moved(root);
    expect(by / loop).toBeCloseTo(0.6, 1);
    expect((await press(page, "Resume motion")).shift / scale).toBeLessThan(1.5);
  });
}

test("brings each item that Tab reaches into view in a parent at scale 0.5", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "SmallerButtons");
  await page.getByRole("button", { name: "Pause motion" }).focus();
  for (const name of ["Halden", "Fernmoor", "Quillet", "Ostrava", "Pikework"]) {
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe(name);
  }
});

test("turns on the spot", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Words");
  await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(30);
  expect((await press(page, "Turn")).shift).toBeLessThan(1.5);
  const from = await moved(root);
  // Past its start it goes on from the end of the group.
  const back = async () => (from.by - (await moved(root)).by + from.loop) % from.loop;
  await expect.poll(back).toBeGreaterThan(10);
  expect(await back()).toBeLessThan(from.loop / 2);
});

test("stops and turns in one go without a jump, and back", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Both");
  await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(30);
  expect((await press(page, "Stop and turn")).shift).toBeLessThan(1.5);
  expect((await press(page, "Go on")).shift).toBeLessThan(1.5);
});

test("keeps its pace after it was hidden", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Words");
  const rate = () =>
    root.evaluate((el) => el.getAnimations({ subtree: true })[0]?.playbackRate ?? 0);
  let full = 0;
  await expect
    .poll(async () => {
      const before = full;
      full = await rate();
      return full > 0.1 && full === before;
    })
    .toBe(true);
  // In one go, without a frame in between: no ResizeObserver hears of that.
  const shown = await root.evaluate((el) => {
    const { style } = el as HTMLElement;
    style.display = "none";
    const hidden = el.getAnimations({ subtree: true }).length;
    style.display = "";
    return { hidden, rate: el.getAnimations({ subtree: true })[0]?.playbackRate };
  });
  expect(shown).toEqual({ hidden: 0, rate: 1 });
  await expect.poll(rate).toBe(full);
});

for (const [dir, turned] of [
  ["ltr", false],
  ["rtl", false],
  ["ltr", true],
] as const) {
  test(`brings each item that Tab reaches into view, and stands still for it: ${dir}${turned ? ", reversed" : ""}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const root = await open(page, "Buttons", { dir });
    if (turned) await press(page, "Turn");
    await page.getByRole("button", { name: "Pause motion" }).focus();
    for (const name of [
      "Halden",
      "Fernmoor",
      "Quillet",
      "Ostrava",
      "Pikework",
      "Lumenry",
      "Tarnholt",
    ]) {
      await page.keyboard.press("Tab");
      expect(await focused(page)).toBe(name);
      expect(await running(root)).toBe(0);
      // The browser itself has not pushed the row aside.
      expect(await root.evaluate((el) => el.scrollLeft)).toBe(0);
    }
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe("outside");
    await expect.poll(() => running(root)).toBe(1);
    // Backwards, and while it is paused, it is the same.
    await press(page, "Pause motion");
    for (const name of ["Tarnholt", "Lumenry", "Pikework"]) {
      await page.keyboard.press("Shift+Tab");
      expect(await focused(page)).toBe(name);
    }
  });
}

test("keeps the item in view that gets the focus as a loop ends", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Buttons");
  await press(page, "Turn");
  await page.getByRole("button", { name: "Pause motion" }).focus();
  await root.evaluate((el) => {
    const [clock] = el.getAnimations({ subtree: true });
    if (!clock) throw new Error("Nothing moves");
    clock.currentTime = 59_999.99;
    el.querySelector("button")?.focus();
  });
  expect(await focused(page)).toBe("Halden");
});

test("brings what has the focus into view in an item wider than the row", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Wide");
  await page.getByRole("button", { name: "Pause motion" }).focus();
  for (const name of ["First", "Last"]) {
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe(name);
  }
});

test("comes into view when Tab reaches it below the fold, and is no wider than its parent", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Below");
  await page.getByRole("button", { name: "Start" }).focus();
  await page.keyboard.press("Tab");
  expect(await focused(page)).toBe("Halden");
  const wide = (el: Element) => el.getBoundingClientRect().width;
  expect(await root.evaluate(wide)).toBe(await root.locator("..").evaluate(wide));
  expect(await root.locator("[data-marquee-group]").count()).toBeLessThan(5);
});

test("follows a link in a repeat, and leaves the focus on the real one", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Links");
  const box = await root.boundingBox();
  if (!box) throw new Error("The row has no box");
  await page.mouse.move(box.x + 300, box.y + box.height / 2);
  await expect(root).toHaveAttribute("data-paused", "");
  const link = root.locator("[data-marquee-copy] a").first();
  await expect(link).toBeInViewport({ ratio: 1 });
  await link.click();
  await expect(page).toHaveURL(/#Halden$/);
  expect(await page.evaluate(() => document.activeElement?.closest("[aria-hidden]") ?? null)).toBe(
    null,
  );
  // Focus from a mouse doesn't hold the row.
  await page.mouse.move(0, 0);
  await expect.poll(() => running(root)).toBe(1);
});

test("gives each item once when everything is selected", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Links");
  await page.keyboard.press("ControlOrMeta+A");
  const text = await page.evaluate(() => String(getSelection()));
  expect(text.match(/Halden|Tarnholt/g)).toEqual(["Halden", "Tarnholt"]);
});

test("shows every item once under reduced motion, at 320 px", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const hydrate of ["never", "now"] as const) {
    const root = await open(page, "Words", { hydrate });
    const found = await root.evaluate((el) => {
      const [group, ...copies] = el.querySelectorAll<HTMLElement>("[data-marquee-group]");
      return {
        wide: (group?.offsetWidth ?? 0) - (el as HTMLElement).offsetWidth,
        copies: copies.filter((copy) => copy.checkVisibility()).length,
        out: [...(group?.children ?? [])].filter((item) => {
          const { left, right } = item.getBoundingClientRect();
          return left < 0 || right > 320;
        }).length,
      };
    });
    expect(found).toEqual({ wide: 0, copies: 0, out: 0 });
  }
});

test("fades its ends only while nobody has to read them", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Buttons");
  const fades = () => root.evaluate((el) => getComputedStyle(el).maskImage !== "none");
  expect(await fades()).toBe(true);
  await page.getByRole("button", { name: "Pause motion" }).focus();
  await page.keyboard.press("Tab");
  expect(await fades()).toBe(false);
  await page.keyboard.press("Shift+Tab");
  expect(await fades()).toBe(true);
  if (browserName !== "webkit") {
    await page.emulateMedia({ forcedColors: "active" });
    expect(await fades()).toBe(false);
    await page.emulateMedia({ forcedColors: "none" });
  }
  await press(page, "Pause motion");
  await expect.poll(fades).toBe(false);
});

/** How far a column's first group is above the place where it rests, and what a loop is long. */
const climbed = (root: Locator) =>
  root.evaluate(async (el) => {
    await new Promise(requestAnimationFrame);
    const group = (el.querySelector("[data-marquee-group]") as Element).getBoundingClientRect();
    return {
      by: el.getBoundingClientRect().top - group.top,
      at: Number(document.timeline.currentTime),
      loop: group.height,
    };
  });

test("a column goes up 40 pixels a second, and is no higher than it was told", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Down");
  await page.waitForTimeout(800);
  const from = await climbed(root);
  await page.waitForTimeout(1000);
  const to = await climbed(root);
  const far = (to.by - from.by + from.loop) % from.loop;
  expect(Math.abs((far / (to.at - from.at)) * 1000 - 40)).toBeLessThan(1);
  const size = await root.evaluate((el) => ({
    high: (el as HTMLElement).offsetHeight,
    wide: (el as HTMLElement).offsetWidth,
    // The gap at the seam is the gap everywhere.
    gaps: [...el.querySelectorAll("button")].slice(1, 9).map((item, i) => {
      const before = el.querySelectorAll("button")[i] as Element;
      return Math.round(item.getBoundingClientRect().top - before.getBoundingClientRect().bottom);
    }),
  }));
  expect(size).toEqual({ high: 300, wide: 240, gaps: Array(8).fill(16) });
});

test("a column pauses on the spot, is scrolled with the arrow keys, and goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "DownWords");
  await expect.poll(async () => (await climbed(root)).by).toBeGreaterThan(20);
  const press = (name: string) =>
    page.getByRole("button", { name }).evaluate(async (button) => {
      const group = document.querySelector("[data-marquee-group]") as Element;
      const now = () => {
        const { top, width } = group.getBoundingClientRect();
        return { top, width };
      };
      await new Promise(requestAnimationFrame);
      const before = now();
      (button as HTMLElement).click();
      await Promise.resolve();
      return { shift: Math.abs(now().top - before.top), wider: now().width - before.width };
    });
  const stop = await press("Pause motion");
  expect(stop.shift).toBeLessThan(1.5);
  expect(stop.wider).toBe(0);
  expect(await running(root)).toBe(0);
  await page.getByRole("button", { name: "Resume motion" }).focus();
  await page.keyboard.press("Tab");
  await expect(root).toBeFocused();
  await root.evaluate((el) => el.scrollTo({ top: 0, behavior: "instant" }));
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => root.evaluate((el) => el.scrollTop)).toBeGreaterThan(10);
  await page.waitForTimeout(500);
  const go = await press("Resume motion");
  expect(go.shift).toBeLessThan(1.5);
  expect(go.wider).toBe(0);
});

test("a column brings each item that Tab reaches into view, and stands still for it", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Down");
  await page.getByRole("button", { name: "Pause motion" }).focus();
  const whole = () =>
    page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const el = document.activeElement as Element;
      const row = el.closest("[data-glowyx-marquee]")?.getBoundingClientRect();
      const item = el.getBoundingClientRect();
      const inside = row && item.top >= row.top + 5 && item.bottom <= row.bottom - 5;
      return `${el.textContent}${inside && !el.closest("[aria-hidden]") ? "" : " is cut off"}`;
    });
  for (const name of ["Halden", "Fernmoor", "Quillet", "Ostrava", "Pikework", "Lumenry"]) {
    await page.keyboard.press("Tab");
    expect(await whole()).toBe(name);
    expect(await running(root)).toBe(0);
    expect(await root.evaluate((el) => el.scrollTop)).toBe(0);
  }
});

test("a wheel over a column that runs scrolls the page", async ({ page }) => {
  const root = await open(page, "Down");
  await page.evaluate(() => {
    document.body.style.paddingBottom = "200vh";
  });
  await root.hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});

test("a column takes the height of the grid's row, and never adds to it", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Beside");
  await expect.poll(() => running(root)).toBe(1);
  expect(await root.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(260);
});

test("a column shows every item once under reduced motion, as high as it needs", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const hydrate of ["never", "now"] as const) {
    const root = await open(page, "Down", { hydrate });
    const found = await root.evaluate((el) => {
      const row = el.getBoundingClientRect();
      const seen = [...el.querySelectorAll("button")].filter((one) => one.checkVisibility());
      return {
        items: seen.length,
        out: seen.filter((one) => one.getBoundingClientRect().bottom > row.bottom).length,
        over: (el.nextElementSibling as Element).getBoundingClientRect().top < row.bottom,
      };
    });
    expect(found).toEqual({ items: 7, out: 0, over: false });
  }
});
