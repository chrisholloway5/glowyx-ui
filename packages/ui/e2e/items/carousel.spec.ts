import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("carousel");

const view = (page: Page) => page.getByRole("group", { name: "Slides" });
const next = (page: Page) => page.getByRole("button", { name: "Next slide" });
const previous = (page: Page) => page.getByRole("button", { name: "Previous slide" });
const dot = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const told = (page: Page) => page.locator("output");

/** Which slides are wholly in view, by the names that they have here. */
const shown = (page: Page) =>
  page.locator("[data-slot=carousel-viewport]").evaluate((box) => {
    const room = box.getBoundingClientRect();
    return [...box.children]
      .filter((slide) => {
        const { left, right, top, bottom } = slide.getBoundingClientRect();
        const { visibility } = getComputedStyle(slide);
        return (
          visibility === "visible" &&
          left > room.left - 1 &&
          right < room.right + 1 &&
          top > room.top - 1 &&
          bottom < room.bottom + 1
        );
      })
      .map((slide) => slide.querySelector("button")?.textContent?.replace("In slide ", ""))
      .join(" ");
  });

/** It shows these slides, and knows it: what comes next is reckoned from there. */
async function shows(page: Page, slides: string) {
  await expect.poll(() => shown(page)).toBe(slides);
  const first = page.getByTestId(`Slide ${slides.split(" ")[0]}`);
  await expect(first).toHaveAttribute("data-current");
  await expect(first).not.toHaveAttribute("inert");
}

/** As a finger does it: the browser scrolls, and nobody has asked the carousel. */
const swipe = (page: Page, by: number, axis: "left" | "top" = "left") =>
  view(page).evaluate((box, [by, axis]) => box.scrollBy({ [axis]: by, behavior: "smooth" }), [
    by,
    axis,
  ] as const);

test("keeps its height and its dots beside something higher", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Beside");
  const slide = await page.getByTestId("Slide 1").boundingBox();
  const dots = await page.getByTestId("dots").boundingBox();
  if (!slide || !dots) throw new Error("not drawn");
  // A card of 160 px, and the room for the rings around it.
  expect(slide.height).toBeLessThan(180);
  expect(dots.y - (slide.y + slide.height)).toBeLessThan(40);
});

test("the buttons, the dots and the keys move it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "One");
  expect(await shown(page)).toBe("1");
  await expect(previous(page)).toHaveAttribute("aria-disabled", "true");
  await next(page).click();
  await shows(page, "2");
  await expect(previous(page)).not.toHaveAttribute("aria-disabled");
  await dot(page, "Go to 4 of 8").click();
  await shows(page, "4");
  await expect(dot(page, "Go to 4 of 8")).toHaveAttribute("aria-current", "true");
  await view(page).focus();
  await page.keyboard.press("ArrowLeft");
  await shows(page, "3");
  await page.keyboard.press("End");
  await shows(page, "8");
  await expect(next(page)).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Home");
  await shows(page, "1");
  await expect(told(page)).toHaveText("1 3 2 7 0");
});

test("on the way from the first to the fifth it stops at none", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "One");
  await dot(page, "Go to 5 of 8").click();
  await shows(page, "5");
  // It stays there, and has never called another one the current.
  await page.waitForTimeout(400);
  expect(await shown(page)).toBe("5");
  await expect(told(page)).toHaveText("4");
});

test("two quick presses lead two slides on", { tag: "@engines" }, async ({ page }) => {
  await open(page, "One");
  await next(page).click();
  await next(page).click();
  await shows(page, "3");
  await expect(told(page)).toHaveText("1 2");
});

test("a swipe tells the number, and only that of the slide that it leads to", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "One");
  await swipe(page, 400);
  await shows(page, "2");
  await expect(told(page)).toHaveText("1");
  await expect(dot(page, "Go to 2 of 8")).toHaveAttribute("aria-current", "true");
});

test("three in view reach the last one at a width that is no whole number", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Several");
  expect(await shown(page)).toBe("1 2 3");
  await expect(page.getByTestId("dots").getByRole("button")).toHaveCount(6);
  // With the key: Safari gives a button no focus for a click.
  await next(page).focus();
  for (const slides of ["2 3 4", "3 4 5", "4 5 6", "5 6 7", "6 7 8"]) {
    await page.keyboard.press("Enter");
    await shows(page, slides);
  }
  await expect(next(page)).toHaveAttribute("aria-disabled", "true");
  await expect(next(page)).toBeFocused();
  await previous(page).click();
  await shows(page, "5 6 7");
});

test("the focus brings a slide in, where several are in view", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Several");
  await page.getByRole("button", { name: "In slide 3" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "In slide 4" })).toBeFocused();
  await expect.poll(() => shown(page)).toContain("4");
  await expect(previous(page)).not.toHaveAttribute("aria-disabled");
});

test("a slide out of view can't take the focus, where one fills it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "One");
  await view(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "In slide 1" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(previous(page)).toBeFocused();
  // The focus that goes out of view is taken to the row, where the arrow keys go on.
  await page.getByRole("button", { name: "In slide 1" }).focus();
  await swipe(page, 616);
  await expect(view(page)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await shows(page, "3");
});

test("moves its own row and never the page", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 300 });
  await open(page, "One");
  await page.evaluate(() => scrollTo({ top: 100, behavior: "instant" }));
  await view(page).evaluate((box) => box.focus({ preventScroll: true }));
  await page.keyboard.press("ArrowRight");
  await shows(page, "2");
  expect(await page.evaluate(() => scrollY)).toBe(100);
});

test("from right to left the keys and the way are turned", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "One", { dir: "rtl" });
  await view(page).focus();
  await page.keyboard.press("ArrowLeft");
  await shows(page, "2");
  await swipe(page, -400);
  await shows(page, "3");
  await page.keyboard.press("ArrowRight");
  await shows(page, "2");
  await expect(told(page)).toHaveText("1 2 1");
});

test("shows what whoever keeps the number says, and nothing else", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Held");
  expect(await shown(page)).toBe("2");
  await next(page).click();
  await page.waitForTimeout(200);
  expect(await shown(page)).toBe("2");
  await swipe(page, 616);
  await expect.poll(() => shown(page)).toBe("3");
  await expect.poll(() => shown(page)).toBe("2");
  await page.getByRole("button", { name: "The fourth" }).click();
  await expect.poll(() => shown(page)).toBe("4");
});

test("a jump is for once, and the next number glides again", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Jumps");
  /** At how many places the row has been on its way. */
  const places = await view(page).evaluateHandle((box) => {
    const seen = new Set<number>();
    box.addEventListener("scroll", () => seen.add(box.scrollLeft));
    return seen;
  });
  await page.getByRole("button", { name: "The second at once" }).click();
  await shows(page, "2");
  expect(await places.evaluate((seen) => seen.size)).toBe(1);
  await page.getByRole("button", { name: "The fourth" }).click();
  await shows(page, "4");
  expect(await places.evaluate((seen) => seen.size)).toBeGreaterThan(3);
});

test("the controls go when all slides fit, and come back", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Fits");
  expect(await shown(page)).toBe("1 2 3");
  await expect(next(page)).toHaveCount(0);
  await expect(page.getByTestId("dots")).toHaveCount(0);
  await expect(view(page)).not.toHaveAttribute("tabindex");
  await page.setViewportSize({ width: 500, height: 700 });
  await expect(next(page)).toBeVisible();
  await expect(page.getByTestId("dots").getByRole("button")).toHaveCount(3);
  await next(page).click();
  await shows(page, "2");
  // It keeps its slide when the window becomes another one.
  await page.setViewportSize({ width: 400, height: 700 });
  await shows(page, "2");
  await expect(dot(page, "Go to 2 of 3")).toHaveAttribute("aria-current", "true");
});

for (const scene of ["Fits", "Unsure"])
  for (const width of [320, 700, 1100])
    test(`nothing jumps when React wakes the page: ${scene}, ${width}px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const places = () =>
        page.locator("[data-testid]:not([data-testid=dots])").evaluateAll((all) =>
          all.map((each) => {
            const { x, y, width, height } = each.getBoundingClientRect();
            return [x, y, width, height].map(Math.round).join();
          }),
        );
      await open(page, scene, { hydrate: 300 });
      const before = await places();
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      expect(await places()).toEqual(before);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

test("keeps the slide that somebody swiped to before React woke the page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "One", { hydrate: 700 });
  await swipe(page, 1232);
  await expect.poll(() => shown(page)).toBe("3");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(dot(page, "Go to 3 of 8")).toHaveAttribute("aria-current", "true");
  expect(await shown(page)).toBe("3");
});

test("keeps the slide, and the focus in it, when others come before it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Grows");
  await next(page).click();
  await shows(page, "6");
  await page.getByRole("button", { name: "Two earlier ones" }).click();
  await page.getByRole("button", { name: "In slide 6" }).focus();
  await expect(page.getByTestId("dots").getByRole("button")).toHaveCount(6);
  expect(await shown(page)).toBe("6");
  await expect(page.getByRole("button", { name: "In slide 6" })).toBeFocused();
  await expect(dot(page, "Go to 4 of 6")).toHaveAttribute("aria-current", "true");
  await expect(told(page)).toHaveText("1 3");
});

test("shows its slide in a part of the page that opens later", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Closed");
  await page.getByRole("button", { name: "Open" }).click();
  await shows(page, "4 5");
  await expect(page.getByTestId("dots").getByRole("button")).toHaveCount(7);
  await next(page).click();
  await shows(page, "5 6");
  await page.getByRole("button", { name: "Open" }).click();
  await page.getByRole("button", { name: "Open" }).click();
  await shows(page, "5 6");
});

test("an upright one takes the arrows up and down", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Upright");
  await view(page).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await shows(page, "2");
  await swipe(page, 200, "top");
  await shows(page, "3");
  await page.keyboard.press("ArrowUp");
  await shows(page, "2");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("without snapping it rests anywhere", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Free");
  await swipe(page, 90);
  const at = () => view(page).evaluate((box) => Math.round(box.scrollLeft));
  await expect.poll(at).toBe(90);
  await page.waitForTimeout(300);
  expect(await at()).toBe(90);
  await next(page).click();
  await shows(page, "2 3");
});

test("follows the slide with its height", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Heights");
  const height = () => view(page).evaluate((box) => Math.round(box.getBoundingClientRect().height));
  expect(await height()).toBe(112);
  await next(page).click();
  await expect.poll(height).toBe(312);
  await next(page).click();
  await expect.poll(height).toBe(172);
});

test("every control has its place, and the slides have the rest", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 1400 });
  await open(page, "Around");
  const place = async (scene: string, part: string) => {
    const box = await page.getByTestId(scene).locator(part).first().boundingBox();
    if (!box) throw new Error(`${part} has no box in ${scene}`);
    return { ...box, end: box.x + box.width, bottom: box.y + box.height };
  };
  for (const scene of [
    "horizontal, overlay",
    "horizontal, below",
    "vertical, overlay",
    "vertical, below",
  ]) {
    const root = await place(scene, "section");
    const slide = await place(scene, "[data-slot=carousel-slide]");
    const next = await place(scene, "[data-slot=carousel-next]");
    const previous = await place(scene, "[data-slot=carousel-previous]");
    expect((await place(scene, "[data-testid=head]")).bottom).toBeLessThan(slide.y);
    expect(slide.x).toBeCloseTo(root.x, 0);
    if (scene.endsWith("overlay")) {
      expect(slide.width).toBeCloseTo(root.width, 0);
      expect(previous.y).toBeGreaterThan(slide.y);
      expect(next.end).toBeLessThan(slide.end);
      continue;
    }
    const bars = await place(scene, "[data-testid=bars]");
    expect(next.end).toBeCloseTo(root.end, 0);
    if (scene.startsWith("vertical")) {
      expect(slide.end).toBeLessThan(next.x);
      expect(bars.y).toBeGreaterThan(previous.bottom);
      expect(bars.bottom).toBeLessThan(next.y);
    } else {
      expect(slide.width).toBeCloseTo(root.width, 0);
      expect(next.y).toBeGreaterThan(slide.bottom);
      expect(bars.end).toBeLessThan(previous.x);
    }
  }
});

test("keys in a field of a slide are the field's", async ({ page }) => {
  await open(page, "Field");
  await page.getByLabel("Name").first().focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("x");
  await expect(page.getByLabel("Name").first()).toHaveValue("Inexs");
  await expect(dot(page, "Go to 1 of 4")).toHaveAttribute("aria-current", "true");
});

test.describe("fading", () => {
  test("shows one, and hides the others from the keys too", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Fade");
    expect(await shown(page)).toBe("1");
    await view(page).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(previous(page)).toBeFocused();
    await next(page).click();
    await shows(page, "2");
    const heights = await page
      .locator("[data-slot=carousel-slide]")
      .evaluateAll((all) => new Set(all.map((each) => each.getBoundingClientRect().top)).size);
    expect(heights).toBe(1);
  });

  test("takes a swipe itself, and not a click", { tag: "@engines" }, async ({ page }) => {
    await open(page, "Fade");
    const drag = async (from: number, to: number) => {
      const box = await view(page).boundingBox();
      if (!box) throw new Error("It has no box");
      await page.mouse.move(box.x + from, box.y + 120);
      await page.mouse.down();
      await page.mouse.move(box.x + (from + to) / 2, box.y + 122, { steps: 4 });
      await page.mouse.move(box.x + to, box.y + 122, { steps: 4 });
      await page.mouse.up();
    };
    await drag(500, 200);
    await shows(page, "2");
    await drag(200, 500);
    await shows(page, "1");
    await drag(300, 297);
    // At the first one there is nothing before it.
    await drag(200, 500);
    await page.waitForTimeout(100);
    await expect(told(page)).toHaveText("1 0");
  });
});

test.describe("rotating", () => {
  const live = (page: Page) => view(page).getAttribute("aria-live");
  const start = (page: Page) => page.getByRole("button", { name: "Start rotation" });
  const stop = (page: Page) => page.getByRole("button", { name: "Stop rotation" });
  const wait = (page: Page) => page.clock.fastForward(5000);

  test.beforeEach(({ page }) => page.clock.install());

  test("goes round once by itself, and is silent for as long", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Rotating");
    await expect(stop(page)).toBeVisible();
    expect(await live(page)).toBe("off");
    for (const slide of ["2", "3", "1"]) {
      await wait(page);
      await shows(page, slide);
    }
    await expect(start(page)).toBeVisible();
    expect(await live(page)).toBe("polite");
    await wait(page);
    await page.waitForTimeout(200);
    expect(await shown(page)).toBe("1");
  });

  test("stops for good when the keys come in, until its button starts it", async ({ page }) => {
    await open(page, "Rotating");
    await expect(stop(page)).toBeVisible();
    await page.keyboard.press("Tab");
    // It is the first stop, and being on it changes nothing yet.
    await expect(stop(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(view(page)).toBeFocused();
    await expect(start(page)).toBeVisible();
    await view(page).evaluate((box) => box.blur());
    await wait(page);
    await page.waitForTimeout(200);
    expect(await shown(page)).toBe("1");
    await start(page).focus();
    await page.keyboard.press("Enter");
    await expect(stop(page)).toBeFocused();
    await wait(page);
    await shows(page, "2");
  });

  test("stops for good at a press", async ({ page }) => {
    await open(page, "Rotating");
    await expect(stop(page)).toBeVisible();
    await next(page).click();
    await expect(start(page)).toBeVisible();
    await shows(page, "2");
    await page.mouse.move(0, 0);
    await wait(page);
    await page.waitForTimeout(200);
    expect(await shown(page)).toBe("2");
  });

  test.describe("with reduced motion", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    test("never does, and moves at once", async ({ page }) => {
      await open(page, "Rotating");
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      await expect(stop(page)).toHaveCount(0);
      await expect(start(page)).toHaveCount(0);
      await wait(page);
      await page.waitForTimeout(200);
      expect(await shown(page)).toBe("1");
      await next(page).click();
      expect(await shown(page)).toBe("2");
    });
  });
});
