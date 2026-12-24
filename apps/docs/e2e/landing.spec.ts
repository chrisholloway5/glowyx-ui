import { expect, type Locator, type Page, test } from "@playwright/test";
import axe from "axe-core";
import { counts } from "../src/lists/counts";

/** Presses Tab until `target` has focus, the way a keyboard user reaches it. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 100; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the control");
}

/** The share of an element that the window shows. */
const shown = (target: Locator) =>
  target.evaluate((el) => {
    const { top, height } = el.getBoundingClientRect();
    return Math.max(0, Math.min(innerHeight, top + height) - Math.max(0, top)) / height;
  });

const live = (page: Page) => page.locator(".home-show [data-live]");
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Texts that end past the window, but for what is hidden or scrolls in a box of its own. */
const cutOff = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const over: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.nodeValue?.trim() || !parent?.closest("header, main")) continue;
      if (parent.closest(".sr-only, code, noscript, [data-slot=line-chart], .home-plate")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const right = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
      if (right > innerWidth + 0.5) over.push(node.nodeValue.trim());
    }
    return over;
  });

async function axeProblems(page: Page) {
  await page.evaluate(axe.source);
  return page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
    });
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target)}`);
  });
}

test.describe("first view", () => {
  test("says what this is, how to have it, and shows it at work and by eye", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toHaveText(
      `${counts.components.toLocaleString("en-US")} React components in your colour`,
    );
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    for (const part of [
      title,
      page.getByRole("link", { name: "Browse components" }),
      page.getByRole("button", { name: "Copy the npm command" }).first(),
      page.locator(".home-show"),
      page.locator(".home-numbers"),
      page.getByRole("heading", { name: "Find it by eye" }),
    ])
      expect(await shown(part)).toBe(1);
    // What there is more of is seen before anybody scrolls.
    for (const plate of await page.locator(".home-row").first().locator(".home-plate").all())
      expect(await shown(plate)).toBeGreaterThanOrEqual(0.5);
  });

  test("leads on to the list of components", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Browse components" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/$/);
  });

  test("puts the npm command on the clipboard and says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await page.getByRole("button", { name: "Copy the npm command" }).first().click();
    await expect(page.getByRole("button", { name: "Copied the npm command" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("npm install glowyx-ui");
  });
});

test.describe("the form", () => {
  test("counts, orders and takes the order back, from the keyboard", async ({ page }) => {
    await page.goto("/");
    const form = live(page);
    await expect(form).toBeVisible();
    await tabTo(page, form.getByRole("textbox", { name: "Quantity" }));
    await page.keyboard.press("ArrowUp");
    await expect(form.getByText("72 of 120").or(form.getByText("69 of 120"))).toBeVisible();
    await tabTo(page, form.getByRole("radio", { name: "Standard, 5 working days" }));
    await page.keyboard.press("ArrowDown");
    await expect(form.getByRole("radio", { name: "Express, 2 working days" })).toBeChecked();
    await tabTo(page, form.getByRole("button", { name: "Place order" }));
    await page.keyboard.press("Enter");
    const cancel = form.getByRole("button", { name: "Cancel order" });
    await expect(cancel).toBeVisible();
    await expect(cancel).toBeFocused();
    await expect(page.getByText(/^Ordered 6\d mugs|^Ordered 60 mugs/)).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(form.getByText("Low stock")).toBeVisible();
  });

  test("takes the place of its drawing without moving anything", async ({ page }) => {
    await page.route(/\.js/, async (route) => {
      await new Promise((done) => setTimeout(done, 300));
      await route.continue();
    });
    await page.goto("/", { waitUntil: "commit" });
    const box = page.locator(".home-show");
    await expect(page.locator("[data-not-alive]")).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    const before = await box.boundingBox();
    await expect(live(page)).toBeVisible();
    expect(await box.boundingBox()).toEqual(before);
  });
});

test.describe("motion", () => {
  const running = (page: Page) =>
    page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === "running").length,
    );

  test("stops with a button, and goes on with the same one", async ({ page }) => {
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    await expect.poll(() => running(page)).toBeGreaterThan(0);
    await tabTo(page, page.getByRole("button", { name: "Pause motion" }));
    await page.keyboard.press("Enter");
    await expect.poll(() => running(page)).toBe(0);
    const play = page.getByRole("button", { name: "Play motion" });
    await expect(play).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(() => running(page)).toBeGreaterThan(0);
  });

  test("isn't there for whoever asks for less, nor is its button", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(live(page)).toBeVisible();
    await expect.poll(() => running(page)).toBe(0);
    await expect(page.getByRole("button", { name: "Pause motion" })).toBeHidden();
  });
});

test.describe("every window", () => {
  for (const width of [305, 320, 375, 480, 640, 768, 960, 1280, 1920]) {
    test(`holds the page at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(live(page)).toBeAttached();
      expect(await sideways(page)).toBe(0);
      expect(await cutOff(page)).toEqual([]);
    });
  }

  for (const [setting, css] of [
    ["twice the text size", "html { font-size: 200% }"],
    [
      "wide text spacing",
      "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
    ],
  ] as const) {
    for (const width of [320, 768, 1280]) {
      test(`shows all its text at ${width}px with ${setting}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/");
        await page.addStyleTag({ content: css });
        await page.locator(".home-show").scrollIntoViewIfNeeded();
        await expect(live(page)).toBeAttached();
        expect(await cutOff(page)).toEqual([]);
        expect(await sideways(page)).toBe(0);
      });
    }
  }
});

test("a command stops short of its Copy button at every width", async ({ page }) => {
  await page.goto("/");
  const command = page.locator("#install code", { hasText: "npx" }).first();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [text, copy] = [
      await command.boundingBox(),
      await command.locator("..").getByRole("button").boundingBox(),
    ];
    if (!text || !copy) throw new Error("no command or no Copy button");
    expect(text.x + text.width).toBeLessThanOrEqual(copy.x);
  }
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("has every word, link and command, and nothing that can't work", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".home-made-of noscript p")).toBeVisible();
    await expect(page.getByText("npm install glowyx-ui").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Copy / })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause motion" })).toHaveCount(0);
    await expect(page.locator(".home-piece a").first()).toBeVisible();
  });
});

test.describe("axe", () => {
  for (const [name, width, scheme] of [
    ["light", 1280, "light"],
    ["dark", 1280, "dark"],
    ["a phone", 320, "light"],
  ] as const) {
    test(`finds nothing, ${name}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(live(page)).toBeAttached();
      expect(await axeProblems(page)).toEqual([]);
    });
  }
});
