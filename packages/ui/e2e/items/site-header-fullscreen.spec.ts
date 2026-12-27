import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const piece = { id: "site-header-fullscreen", show: "block" };
const menuButton = (page: Page) => page.getByRole("button", { name: "Menu" });
const stage = (page: Page) => page.getByRole("dialog", { name: "Menu" });

const open = async (page: Page) => {
  await menuButton(page).click();
  await expect(stage(page)).toBeVisible();
  await expect(stage(page).getByRole("link").nth(1)).toBeFocused();
};

const placeOf = (page: Page, name: "Menu" | "Close") =>
  page.evaluate((word) => {
    const button = [...document.querySelectorAll("button")].find(
      (one) => one.getAttribute("aria-label") === word,
    );
    const boxOf = (element: Element | null | undefined) => {
      const { left, top, width, height } = element?.getBoundingClientRect() ?? new DOMRect();
      return [left, top, width, height].map((side) => Math.round(side * 2) / 2);
    };
    return { button: boxOf(button), lines: boxOf(button?.querySelector("svg")) };
  }, name);

test("the button that closes lies exactly over the one that opens, in any language and at any width", {
  tag: "@engines",
}, async ({ page }) => {
  const words = [undefined, { menu: "Menu", close: "Schließen und zurück" }];
  for (const dir of [undefined, "rtl"] as const)
    for (const labels of words)
      for (const [width, height] of [
        [390, 844],
        [1280, 800],
      ] as const) {
        await page.setViewportSize({ width, height });
        await openPiece(page, piece, { ...(dir && { dir }), props: labels ? { labels } : {} });
        const before = await placeOf(page, "Menu");
        const logo = await page.locator("header a").first().boundingBox();
        await menuButton(page).click();
        await expect(stage(page)).toBeVisible();
        const about = `${dir ?? "ltr"} ${labels?.close ?? "Close"} ${width}`;
        const name = (labels?.close ?? "Close") as "Close";
        expect(await placeOf(page, name), about).toEqual(before);
        // And the logo over the logo.
        const inStage = await stage(page).getByRole("link").first().boundingBox();
        expect(inStage?.x, about).toBeCloseTo(logo?.x ?? Number.NaN, 0);
        // A second press on the same spot closes it.
        await page.mouse.click(
          (before.button[0] ?? 0) + (before.button[2] ?? 0) / 2,
          (before.button[1] ?? 0) + (before.button[3] ?? 0) / 2,
        );
        await expect(stage(page)).toHaveCount(0);
      }
});

test("the focus stays in the stage, and Escape and Back give it back to the button", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await openPiece(page, piece);
  await open(page);
  const reached = new Set<string>();
  for (let step = 0; step < 14; step++) {
    await page.keyboard.press("Tab");
    const where = await page.evaluate(() => {
      const { activeElement } = document;
      if (!activeElement?.closest("[role=dialog]")) return "outside";
      return activeElement.getAttribute("href") ?? activeElement.getAttribute("aria-label") ?? "?";
    });
    reached.add(where);
  }
  expect([...reached]).not.toContain("outside");
  // Safari's Tab leaves links out unless people set it otherwise, and no key reaches one in Playwright's WebKit.
  const links = browserName === "webkit" ? [] : ["#work", "#contact", "#letter"];
  expect([...reached]).toEqual(expect.arrayContaining(["Close", ...links]));
  await page.keyboard.press("Escape");
  await expect(stage(page)).toHaveCount(0);
  await expect(menuButton(page)).toBeFocused();

  const address = page.url();
  await open(page);
  await page.goBack();
  await expect(stage(page)).toHaveCount(0);
  expect(page.url()).toBe(address);
});

test("the ring of the focus lies around the words of a link and not over them", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [width, height] of [
    [320, 700],
    [390, 844],
    [1280, 800],
  ] as const)
    for (const dir of [undefined, "rtl"] as const) {
      await page.setViewportSize({ width, height });
      await openPiece(page, piece, dir && { dir });
      await menuButton(page).focus();
      await page.keyboard.press("Enter");
      await expect(stage(page).getByRole("link").nth(1)).toBeFocused();
      // Of all links in the lists, also those at the foot. The keys came last, so a focus shows its ring.
      const links = stage(page).getByRole("listitem").getByRole("link");
      expect(await links.count()).toBeGreaterThan(4);
      for (const link of await links.all()) {
        await link.focus();
        const room = await link.evaluate((it) => {
          const style = getComputedStyle(it);
          const [ring, offset] = [parseFloat(style.outlineWidth), parseFloat(style.outlineOffset)];
          const box = it.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(it);
          const words = range.getBoundingClientRect();
          return {
            ring,
            // From the ring's inner edge to the words, and from its outer edge to the edge of the window.
            words: Math.min(words.left - box.left, box.right - words.right) + offset,
            window: Math.min(box.left, innerWidth - box.right) - offset - ring,
          };
        });
        const about = `${await link.textContent()} ${dir ?? "ltr"} ${width}`;
        expect(room.ring, about).toBeGreaterThan(1);
        expect(room.words, about).toBeGreaterThanOrEqual(2);
        expect(room.window, about).toBeGreaterThan(0);
      }
    }
});

test("the whole menu fits a common window without scrolling, also below a bar that stands far down", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [width, height, above] of [
    [1280, 800, 0],
    [1280, 800, 120],
    [390, 844, 0],
    [1280, 800, 400],
    [390, 844, 700],
  ] as const) {
    await page.setViewportSize({ width, height });
    await openPiece(page, piece);
    await page.addStyleTag({ content: `body { padding-top: ${above}px !important }` });
    await open(page);
    const about = `${width}, ${above} px down`;
    for (const name of ["Contact", "A letter, four times a year"])
      await expect(stage(page).getByRole("link", { name }), about).toBeInViewport({ ratio: 1 });
    expect(
      await stage(page).evaluate((dialog) =>
        [dialog, ...dialog.querySelectorAll("*")].some(
          (box) =>
            box.scrollHeight > box.clientHeight + 1 &&
            /auto|scroll/.test(getComputedStyle(box).overflowY),
        ),
      ),
      about,
    ).toBe(false);
    await page.keyboard.press("Escape");
    await expect(menuButton(page)).toBeFocused();
  }
});

test("everything is reachable in a window 400 px high, and with text of twice the size on a phone", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [width, height, size] of [
    [1280, 400, "100%"],
    [390, 700, "200%"],
    [320, 480, "100%"],
  ] as const) {
    await page.setViewportSize({ width, height });
    await openPiece(page, piece);
    await page.evaluate((to) => {
      document.documentElement.style.fontSize = to;
    }, size);
    await open(page);
    // The name of the company is whole, there and on the page.
    for (const name of await page.locator("[data-slot=sample-logo-name]").all())
      expect(await name.evaluate((one) => one.scrollWidth - one.clientWidth)).toBeLessThanOrEqual(
        1,
      );
    const last = stage(page).getByRole("link", { name: "A letter, four times a year" });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    // The way out stays where it is.
    await expect(stage(page).getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 0.9 });
    expect(
      await stage(page).evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth),
      `${width}`,
    ).toBeLessThanOrEqual(0);
  }
});

test("the page beneath doesn't scroll, and a link to a place on it closes the stage and goes there", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, piece);
  await page.evaluate(() => {
    const place = document.createElement("h2");
    place.id = "people";
    place.textContent = "People";
    place.style.marginTop = "2000px";
    document.body.append(place);
    document.body.style.paddingBottom = "2000px";
  });
  await open(page);
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await stage(page)
    .getByRole("link", { name: /^People/ })
    .click();
  await expect(stage(page)).toHaveCount(0);
  await expect(page.locator("#people")).toBeInViewport();
});

test("a picture belongs to the link under the pointer or with the focus, on wide windows alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, piece);
  await open(page);
  const shown = () =>
    stage(page)
      .locator("[aria-hidden=true] > div")
      .evaluateAll((all) => all.findIndex((one) => getComputedStyle(one).opacity === "1"));
  await expect.poll(shown).toBe(0);
  await stage(page)
    .getByRole("link", { name: /^Services/ })
    .focus();
  await expect.poll(shown).toBe(1);
  await stage(page).getByRole("link", { name: /^Jobs/ }).hover();
  await expect.poll(shown).toBe(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(stage(page).locator("[aria-hidden=true] > div")).toHaveCount(0);
});

test("without scripts all links stand below the logo, and no button that does nothing", async ({
  page,
  browser,
}) => {
  await openPiece(page, piece);
  const still = await withoutScripts(browser, page);
  await expect(still.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(5);
  await expect(menuButton(still)).toBeHidden();
  await still.context().close();
});
