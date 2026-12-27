import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-edge-inset");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, bottom: found.y + found.height };
}
const region = (page: Page, name: string) => page.getByRole("region", { name });

test("bars at one edge stand on each other, also when one of them wraps", async ({ page }) => {
  await open(page, "LongPage");
  const gap = async () =>
    (await box(region(page, "Cookies"))).y - (await box(region(page, "Save"))).bottom;
  const before = (await box(region(page, "Cookies"))).height;
  expect(Math.abs(await gap())).toBeLessThan(0.1);
  await page.setViewportSize({ width: 320, height: 720 });
  expect((await box(region(page, "Cookies"))).height).toBeGreaterThan(before);
  await expect.poll(async () => Math.abs(await gap())).toBeLessThan(0.1);
});

test("a control that is reached with Tab isn't behind a bar @engines", async ({ page }) => {
  await open(page, "LongPage");
  /** The name of what has focus, once it is between the bars. */
  const clear = () =>
    page.evaluate(() => {
      const at = (el: Element | null) => el?.getBoundingClientRect() ?? new DOMRect();
      const focused = at(document.activeElement);
      const free =
        focused.top >= at(document.querySelector("[aria-label=Head]")).bottom &&
        focused.bottom <= at(document.querySelector("[aria-label=Save]")).top;
      return free ? document.activeElement?.getAttribute("aria-label") : "behind a bar";
    });
  // Far enough to scroll down, and back up again.
  for (let i = 1; i <= 13; i += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(clear).toBe(`Field ${i}`);
  }
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  for (let i = 12; i >= 1; i -= 1) {
    await page.keyboard.press("Shift+Tab");
    await expect.poll(clear).toBe(`Field ${i}`);
  }
});

test("a toast stays above the bar, and comes down when it goes", async ({ page }) => {
  await open(page, "WithToast");
  await page.getByRole("button", { name: "Toast" }).click();
  const note = page.locator("[data-slot=toast]");
  await expect(note).toBeVisible();
  await expect
    .poll(async () => (await box(region(page, "Save"))).y - (await box(note)).bottom)
    .toBeGreaterThan(8);
  await page.getByRole("button", { name: "Bar" }).click();
  await expect.poll(async () => (await box(note)).bottom).toBeGreaterThan(670);
  expect(await page.evaluate(() => document.documentElement.getAttribute("style") ?? "")).toBe("");
});

/** Where the bar of a scene is, and what brings it. */
const sticking = {
  SticksSelection: "[data-slot=selection-bar]",
  SticksSave: "[data-slot=save-bar]",
  SticksForm: "[data-slot=form-actions]",
};
for (const [scene, slot] of Object.entries(sticking)) {
  test(`a toast stays above a bar only while that sticks to the edge, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    if (scene === "SticksSave") await page.getByRole("textbox").fill("Ada");
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole("button", { name: "Toast" }).click();
    const [note, bar] = [page.locator("[data-slot=toast]"), page.locator(slot)];
    await expect(note).toBeVisible();
    const gap = async () => (await box(bar)).y - (await box(note)).bottom;
    await expect.poll(gap).toBeGreaterThan(8);
    expect(await gap()).toBeLessThan(60);
    // Past its place the bar goes up with the page, and nothing is at the window's edge.
    await page.evaluate(() => scrollTo(0, 1400));
    await expect.poll(async () => (await box(note)).bottom).toBeGreaterThan(670);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(gap).toBeGreaterThan(8);
  });
}

test("a toast comes down when a bar that sticks leaves", async ({ page }) => {
  await open(page, "SticksSelection");
  await page.getByRole("button", { name: "Toast" }).click();
  const note = page.locator("[data-slot=toast]");
  await expect.poll(async () => (await box(note)).bottom).toBeLessThan(660);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect.poll(async () => (await box(note)).bottom).toBeGreaterThan(670);
  expect(await page.evaluate(() => document.documentElement.getAttribute("style") ?? "")).toBe("");
});

test("a toast stays above a bar in a box that scrolls by itself", async ({ page }) => {
  await open(page, "SticksInABox");
  await page.getByRole("button", { name: "Toast" }).click();
  const [note, bar] = ["toast", "app-screen-footer"].map((slot) =>
    page.locator(`[data-slot=${slot}]`),
  ) as [Locator, Locator];
  await expect.poll(async () => (await box(bar)).y - (await box(note)).bottom).toBeGreaterThan(8);
});

test("a floating button stays above a bar that sticks", async ({ page }) => {
  await open(page, "SticksUnderADial");
  await page.getByRole("textbox").fill("Ada");
  await page.evaluate(() => scrollTo(0, 0));
  await expect
    .poll(
      async () =>
        (await box(page.locator("[data-slot=save-bar]"))).y -
        (await box(page.getByRole("button", { name: "New" }))).bottom,
    )
    .toBeGreaterThan(8);
});

for (const scene of [
  "HeadOfSite",
  "FloatingHead",
  "Shell",
  "Bars",
  "Contents",
  "Thumb",
  "Notice",
  "Fixed",
]) {
  test(`what is in a bar gets focus without moving the page, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await open(page, scene);
    const inBars = page.locator(":is(a, button):visible");
    await expect(inBars.first()).toBeVisible();
    const count = await inBars.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await page.evaluate(() => scrollTo(0, 600));
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(600);
      await inBars.nth(i).focus();
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => scrollY), `the ${i + 1}. of the bars`).toBe(600);
    }
  });
}

test("a list that scrolls within a bar shows what has focus", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await open(page, "Contents");
  await page.getByRole("button").first().click();
  const list = page.locator("[data-slot=table-of-contents-list]");
  for (const i of [0, 30, 29, 28, 20, 5, 4, 3, 2, 1, 0]) {
    const link = list.getByRole("link").nth(i);
    await link.focus();
    await expect
      .poll(
        async () => {
          const [inner, outer] = [await box(link), await box(list)];
          // In view, or by a part of it: Firefox and WebKit are content with a part.
          return inner.bottom > outer.y + 8 && inner.y < outer.bottom - 8;
        },
        `line ${i + 1}`,
      )
      .toBe(true);
  }
});

test("the same in a box that scrolls by itself", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "It moves such a box by any focus in what sticks to it");
  await open(page, "Screen");
  const screen = page.locator("[data-slot=app-screen-body]");
  const at = () => screen.evaluate((el) => Math.round(el.scrollTop));
  for (const name of ["In the bar", "In the bar below"]) {
    await screen.evaluate((el) => el.scrollTo(0, 500));
    await expect.poll(at).toBe(500);
    await screen.getByRole("link", { name, exact: true }).focus();
    await page.waitForTimeout(100);
    expect(await at(), name).toBe(500);
  }
});

for (const scene of ["Jumps", "ShellJumps", "OwnBar"]) {
  test(`a jump ends right below the bar, and not a bar's height further down, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    for (const [id, name] of [
      ["prices", "Prices"],
      ["hours", "Hours"],
    ] as const) {
      await page.evaluate((to) => {
        location.hash = to;
      }, id);
      const heading = page.getByRole("heading", { name });
      const gap = async () => (await box(heading)).y - (await box(region(page, "Head"))).bottom;
      await expect.poll(gap, name).toBeLessThan(40);
      expect(await gap(), name).toBeGreaterThanOrEqual(8);
    }
  });
}

/** Goes there at once, and waits until the page has come to rest. */
async function rest(page: Page, top: number, box = "html") {
  const place = page.locator(box);
  await place.evaluate((el, to) => el.scrollTo({ top: to, behavior: "instant" }), top);
  await expect.poll(() => place.evaluate((el) => Math.round(el.scrollTop))).toBe(top);
  // The page looks once a frame: two moves in one frame are one for it, and a way back in it isn't seen.
  await page.evaluate(
    () => new Promise((heard) => requestAnimationFrame(() => requestAnimationFrame(heard))),
  );
}
/** As with a mouse: `click` would bring the field into view first, and may move the page for it. */
async function press(page: Page, field: Locator) {
  // A bar below another one glides to its place.
  await expect
    .poll(async () => {
      const before = (await box(field)).y;
      await page.waitForTimeout(60);
      return (await box(field)).y - before;
    })
    .toBe(0);
  const { x, y, height } = await box(field);
  await page.mouse.click(x + 12, y + height / 2);
  await expect(field).toBeFocused();
}

for (const scene of [
  "TypeInNavbar",
  "TypeInFloating",
  "TypeInBars",
  "TypeInShell",
  "TypeInBanner",
  "TypeInSticky",
  "TypeInSitePage",
  "TypeInScreen",
  // Fixed to the window.
  "TypeInFixed",
  "TypeInSave",
  "TypeInSelection",
  "TypeInCard",
  "TypeInBuyBar",
]) {
  test(`typing in a bar leaves the page where it is, ${scene}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 640 });
    await open(page, scene);
    const scroller = scene === "TypeInScreen" ? "[data-slot=app-screen-body]" : "html";
    const place = page.locator(scroller);
    const at = () => place.evaluate((el) => Math.round(el.scrollTop));
    const padding = () => place.evaluate((el) => getComputedStyle(el).scrollPadding);
    // From further down, or a bar that hides on the way would be away.
    await rest(page, 700, scroller);
    await rest(page, 600, scroller);
    // The page hears of the way back a moment later. While such a bar is away its place is kept, with less room below it.
    await expect(page.locator("[data-slot=navbar][data-away]")).toHaveCount(0);
    const before = await padding();
    const fields = page.getByRole("textbox").and(page.locator(":not([aria-label='In the page'])"));
    await expect(fields.first()).toBeVisible();
    for (const field of await fields.all()) {
      await rest(page, 600, scroller);
      await press(page, field);
      for (const key of ["l", "a", "m", "p", "ArrowLeft", "Backspace", "Home", "x"]) {
        await page.keyboard.press(key);
        // Until the padding is back, and a frame more: what it moves then would show.
        await expect.poll(padding).toBe(before);
        await page.waitForTimeout(50);
        expect(await at(), `${key} in ${await field.getAttribute("aria-label")}`).toBe(600);
      }
      await expect(field).toHaveJSProperty("scrollTop", 0);
    }
  });
}

test("a search in a bar leads to a place below the bar", { tag: "@engines" }, async ({ page }) => {
  await open(page, "SearchInBar");
  await rest(page, 300);
  await press(page, page.getByLabel("Field"));
  // Enter comes right after the last letter, when the page may still be held.
  await page.keyboard.type("li");
  await page.keyboard.press("Enter");
  const gap = async () =>
    (await box(page.locator("#line-30"))).y - (await box(page.getByRole("banner"))).bottom;
  await expect.poll(gap).toBeLessThan(40);
  expect(await gap()).toBeGreaterThanOrEqual(8);
});

test("typing brings back a field that isn't in its place", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await open(page, "SearchInBar");
  const head = page.getByRole("banner");
  /** How far a field is below the bar at the top. */
  const gap = async (field: Locator) => (await box(field)).y - (await box(head)).bottom;
  // Firefox brings a cursor into view and no further, whatever the page's scroll-padding says.
  const least = browserName === "firefox" ? -61 : -1;
  // In a bar that its section has taken along.
  const field = page.getByLabel("Field");
  await rest(page, 300);
  await press(page, field);
  await rest(page, 1000);
  expect(await gap(field)).toBeLessThan(-57);
  await page.keyboard.press("a");
  await expect.poll(() => gap(field)).toBeGreaterThanOrEqual(least);
  // In the page itself.
  const inPage = page.getByLabel("In the page");
  await rest(page, 600);
  await press(page, inPage);
  await rest(page, 1100);
  expect(await gap(inPage)).toBeLessThan(-57);
  await page.keyboard.press("a");
  await expect.poll(() => gap(inPage)).toBeGreaterThanOrEqual(least);
});

/** The name of what has the focus. */
const focused = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null);

for (const scene of [
  "TypeInNavbar",
  "TypeInBars",
  "TypeInShell",
  "TypeInBanner",
  "TypeInSticky",
  "TypeInSitePage",
  "TypeInScreen",
]) {
  test(`Tab goes into the fields of a bar without moving the page, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 640 });
    await open(page, scene);
    const scroller = scene === "TypeInScreen" ? "[data-slot=app-screen-body]" : "html";
    const at = () => page.locator(scroller).evaluate((el) => Math.round(el.scrollTop));
    const fields = page.getByRole("textbox").and(page.locator(":not([aria-label='In the page'])"));
    const count = await fields.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      const field = fields.nth(i);
      await rest(page, 600, scroller);
      // From a button right before it, and back from one right after it.
      for (const [where, key] of [
        ["beforebegin", "Tab"],
        ["afterend", "Shift+Tab"],
      ] as const) {
        const button = await field.evaluateHandle((el, side) => {
          const made = document.createElement("button");
          el.insertAdjacentElement(side, made);
          made.focus({ preventScroll: true });
          return made;
        }, where);
        expect(await at()).toBe(600);
        await page.keyboard.press(key);
        await expect(field).toBeFocused();
        // A smooth page would only be on its way.
        await page.waitForTimeout(250);
        expect(await at(), `${key} to field ${i + 1}`).toBe(600);
        await button.evaluate((el) => el.remove());
      }
    }
  });
}

for (const scene of ["TypeInNavbar", "TypeInShell", "TypeInSticky", "TypeInScreen"]) {
  test(`a script leads from a button to a field in a bar, and the page stays, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 640 });
    await open(page, scene);
    const scroller = scene === "TypeInScreen" ? "[data-slot=app-screen-body]" : "html";
    const at = () => page.locator(scroller).evaluate((el) => Math.round(el.scrollTop));
    const field = page
      .getByRole("textbox")
      .and(page.locator(":not([aria-label='In the page'])"))
      .first();
    // As the cross of a search does. An app may move the page itself before, and that stands.
    for (const own of [600, 400]) {
      await rest(page, 600, scroller);
      await field.evaluate(
        (el, [scroller, own]) => {
          const made = document.createElement("button");
          el.insertAdjacentElement("afterend", made);
          made.focus({ preventScroll: true });
          document.querySelector(scroller)?.scrollTo({ top: own, behavior: "instant" });
          el.focus();
          made.remove();
        },
        [scroller, own] as const,
      );
      await expect(field).toBeFocused();
      await page.waitForTimeout(250);
      expect(await at()).toBe(own);
      await field.evaluate((el) => el.blur());
    }
  });
}

test("a script shows a field in a bar whose section is out of sight", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await open(page, "Further");
  await page.getByRole("button", { name: "Between" }).focus();
  const field = page.getByLabel("Below");
  await field.evaluate((el) => el.focus());
  await expect(field).toBeInViewport({ ratio: 1 });
});

test("Tab from a field in a bar to one in the page shows that one below the bar", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await open(page, "SearchInBar");
  const bottom = async () =>
    Math.max(
      (await box(page.getByRole("banner"))).bottom,
      (await box(page.locator("[data-slot=sticky-bar]"))).bottom,
    );
  await rest(page, 300);
  await press(page, page.getByLabel("Field"));
  // Right after a letter, when the page may still be held.
  await page.keyboard.press("a");
  // The one in the page is out of sight above, so that the browser brings it to the bar's edge.
  await page.evaluate(() => scrollTo({ top: 1100, behavior: "instant" }));
  await page.keyboard.press("Tab");
  await expect.poll(() => focused(page)).toBe("In the page");
  const inPage = page.getByLabel("In the page");
  await expect.poll(async () => (await box(inPage)).y - (await bottom())).toBeGreaterThanOrEqual(0);
});

for (const [scene, edge] of [
  ["LeavesNavbar", "top"],
  ["LeavesFloating", "top"],
  ["LeavesShell", "top"],
  ["LeavesTop", "top"],
  ["LeavesBottom", "bottom"],
  ["LeavesNav", "bottom"],
] as const) {
  test(`Tab into a bar that has left brings the bar, and doesn't move the page, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 640 });
    await open(page, scene);
    const bar = page.locator("[data-away]");
    const at = () => page.evaluate(() => Math.round(document.documentElement.scrollTop));
    const last = page.getByRole("button", { name: "Last" });
    // From the page the keys lead to the end of a bar above it, and to the start of one below it.
    const ways = [edge === "top" ? last : page.getByRole("button", { name: "First" })];
    if (edge === "top") ways.push(page.getByRole("textbox"));
    for (const [i, target] of ways.entries()) {
      if (i > 0) await last.evaluate((el) => el.setAttribute("tabindex", "-1"));
      await rest(page, 300);
      await rest(page, 900);
      await expect(bar).toHaveCount(1);
      // Gone, and not on its way.
      await expect
        .poll(async () => {
          const { y, bottom } = await box(target);
          return bottom <= 0 || y >= 640;
        })
        .toBe(true);
      const button = await bar.evaluateHandle((el, side) => {
        const made = document.createElement("button");
        made.style.cssText = "position: fixed; top: 300px; left: 0";
        el.insertAdjacentElement(side === "top" ? "afterend" : "beforebegin", made);
        made.focus({ preventScroll: true });
        return made;
      }, edge);
      expect(await at()).toBe(900);
      await page.keyboard.press(edge === "top" ? "Shift+Tab" : "Tab");
      await expect(target).toBeFocused();
      await page.waitForTimeout(300);
      expect(await at()).toBe(900);
      const { y, bottom } = await box(target);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(640);
      await target.evaluate((el) => el.blur());
      await button.evaluate((el) => el.remove());
    }
  });
}

for (const [key, name] of [
  ["Shift+Tab", "Above"],
  ["Tab", "Below"],
] as const) {
  test(`${key} shows a field in a bar whose section is out of sight`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 640 });
    await open(page, "Further");
    await page.getByRole("button", { name: "Between" }).focus();
    await page.keyboard.press(key);
    const field = page.getByLabel(name);
    await expect(field).toBeFocused();
    await expect(field).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("a");
    await page.waitForTimeout(100);
    await expect(field).toBeInViewport({ ratio: 1 });
  });
}
