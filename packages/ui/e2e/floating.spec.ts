import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("floating");

const popoverOf = (page: Page) => page.locator("[data-slot=popover-content]");
const previewOf = (page: Page) => page.locator("[data-slot=preview-card-content]");
const tooltipOf = (page: Page) => page.locator("[data-slot=tooltip-content]");

/** Waits for the popup to be drawn at its full size: it scales in from 95%. */
async function settled(popup: Locator) {
  await expect(popup).toBeVisible();
  await popup.evaluate((el) =>
    Promise.all(el.getAnimations().map((animation) => animation.finished)),
  );
}

/** Where the popup is on the screen, and whether its content is wider than it. */
function placeOf(popup: Locator) {
  return popup.evaluate((el) => {
    const { top, right, bottom, left } = el.getBoundingClientRect();
    return {
      onScreen: top >= 0 && left >= 0 && right <= window.innerWidth && bottom <= window.innerHeight,
      textInside: el.scrollWidth <= el.clientWidth,
      pageScrollsSideways: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
}
const inPlace = { onScreen: true, textInside: true, pageScrollsSideways: false };

/** How far the focus ring of the focused element reaches past the box it may be drawn in. */
function ringCutOff(popup: Locator) {
  return popup.evaluate((el) => {
    // An Input's ring is 3px wide; a Button's is 3px with a gap of 2px.
    const ring = document.activeElement?.localName === "input" ? 3 : 5;
    const box = document.activeElement?.getBoundingClientRect() ?? new DOMRect();
    const frame = el.getBoundingClientRect();
    const top = Math.max(frame.top + el.clientTop, 0);
    const bottom = Math.min(frame.top + el.clientTop + el.clientHeight, window.innerHeight);
    const left = Math.max(frame.left + el.clientLeft, 0);
    const right = Math.min(frame.left + el.clientLeft + el.clientWidth, window.innerWidth);
    return Math.max(
      0,
      top - (box.top - ring),
      box.bottom + ring - bottom,
      left - (box.left - ring),
      box.right + ring - right,
    );
  });
}

/** Leaves the fixture's last part, which fits the screen: the page has nothing to scroll. */
const shortPage = "header, main { display: none !important }";

const pageHeight = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

for (const { where, width, height } of [
  { where: "dialog", width: 390, height: 664 },
  { where: "dialog", width: 640, height: 400 },
  { where: "header", width: 640, height: 400 },
]) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test(`every part of a tall popover in a ${where} can be reached`, async ({ page }) => {
      await open(page);
      if (where === "dialog") await page.getByRole("button", { name: "Open dialog" }).click();
      await page.getByRole("button", { name: `Filter in ${where}` }).click();
      const popup = popoverOf(page);
      await settled(popup);
      expect(await placeOf(popup)).toEqual(inPlace);
      for (const name of ["Name", "Email", "City", "Country", "Phone"]) {
        await expect(popup.getByRole("textbox", { name })).toBeFocused();
        expect(await ringCutOff(popup), `the ring of ${name}`).toBe(0);
        await page.keyboard.press("Tab");
      }
      await expect(popup.getByRole("button", { name: "Apply" })).toBeFocused();
      expect(await ringCutOff(popup), "the ring of Apply").toBe(0);
      await popup.hover();
      await page.mouse.wheel(0, -2000);
      await expect(popup.getByRole("heading", { name: "Filter customers" })).toBeInViewport({
        ratio: 1,
      });
    });
  });
}

test.describe("a short screen", () => {
  test.use({ viewport: { width: 640, height: 400 } });

  test("a tall preview card scrolls inside itself", async ({ page }) => {
    await open(page);
    await page.getByRole("link", { name: "Terms" }).hover();
    const popup = previewOf(page);
    await settled(popup);
    expect(await placeOf(popup)).toEqual(inPlace);
    await popup.hover();
    await page.mouse.wheel(0, 2000);
    await expect(popup.getByText("Phone")).toBeInViewport({ ratio: 1 });
  });

  test("a popover scrolls and doesn't squash the text areas in it", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Note", exact: true }).click();
    const popup = popoverOf(page);
    await settled(popup);
    for (const name of ["Note", "Reason"]) {
      const rows = await popup.getByRole("textbox", { name }).evaluate((el) => {
        return el.clientHeight / Number.parseFloat(getComputedStyle(el).lineHeight);
      });
      expect(rows, name).toBeGreaterThanOrEqual(8);
    }
  });

  // An absolutely positioned part escapes a scroller that isn't positioned itself.
  for (const { trigger, role, popupOf } of [
    { trigger: "Checkboxes", role: "button", popupOf: popoverOf },
    { trigger: "Hidden text", role: "button", popupOf: popoverOf },
    { trigger: "Topics", role: "link", popupOf: previewOf },
  ] as const) {
    test(`${trigger}: what a popup hides doesn't make the page longer`, async ({ page }) => {
      await open(page, { host: shortPage });
      const link = page.getByRole(role, { name: trigger });
      if (role === "link") await link.hover();
      else await link.click();
      const popup = popupOf(page);
      await settled(popup);
      expect(await popup.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      expect(await pageHeight(page)).toBe(400);
    });
  }

  test("the page stays where it is at the end of a popover", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Note", exact: true }).click();
    const popup = popoverOf(page);
    await settled(popup);
    await popup.hover();
    for (let step = 0; step < 6; step++) {
      await page.mouse.wheel(0, 400);
      // A new gesture, so the browser picks again what it scrolls.
      await page.waitForTimeout(250);
    }
    const end = await popup.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
    expect(end).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  // A card opens under the pointer of somebody who is scrolling past its link.
  test("the page still scrolls with the pointer on a short preview card", async ({ page }) => {
    await open(page);
    await page.getByRole("link", { name: "Long preview" }).hover();
    await settled(previewOf(page));
    await previewOf(page).hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  test("a popover laid out as a row lets its field give way to the button", async ({ page }) => {
    await open(page, { host: shortPage });
    await page.getByRole("button", { name: "Row" }).click();
    await settled(popoverOf(page));
    expect(await placeOf(popoverOf(page))).toEqual(inPlace);
  });

  test("a list that may shrink scrolls by itself between the title and the button", async ({
    page,
  }) => {
    await open(page, { host: shortPage });
    await page.getByRole("button", { name: "List" }).click();
    const popup = popoverOf(page);
    await settled(popup);
    expect(await popup.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
    const list = page.getByTestId("people");
    expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await expect(popup.getByRole("button", { name: "Apply" })).toBeInViewport({ ratio: 1 });
  });

  // Browsers draw a scrollbar's track square, over the round corners.
  for (const { name, role, popupOf } of [
    { name: "Checkboxes", role: "button", popupOf: popoverOf },
    { name: "Topics", role: "link", popupOf: previewOf },
    { name: "Wordy", role: "button", popupOf: tooltipOf },
  ] as const) {
    test(`${name}: the scrollbar has a clear track`, async ({ page }) => {
      await open(page, { host: shortPage });
      const trigger = page.getByRole(role, { name });
      if (name === "Checkboxes") await trigger.click();
      else await trigger.hover();
      await settled(popupOf(page));
      const colours = await popupOf(page).evaluate((el) => getComputedStyle(el).scrollbarColor);
      expect(colours).toMatch(/ rgba\(0, 0, 0, 0\)$/);
    });
  }
});

test.describe("a small screen with its text at 200%", () => {
  test.use({ viewport: { width: 320, height: 400 } });

  test("a tooltip with too many words scrolls inside itself", async ({ page }) => {
    await open(page, { host: `${shortPage} html { font-size: 200% }` });
    await page.getByRole("button", { name: "Wordy" }).hover();
    const popup = tooltipOf(page);
    await settled(popup);
    expect(await placeOf(popup)).toEqual(inPlace);
    await popup.hover();
    await page.mouse.wheel(0, 2000);
    await expect
      .poll(() => popup.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
      .toBeLessThanOrEqual(1);
  });
});

test("a tooltip keeps clear of its button's focus ring", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Publish" });
  await page.getByRole("button", { name: "Long tooltip" }).focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  const popup = tooltipOf(page).filter({ hasText: "Add a title first" });
  await settled(popup);
  const [tip, box] = await Promise.all([popup.boundingBox(), button.boundingBox()]);
  if (!tip || !box) throw new Error("not drawn");
  // The ring is 3px with a gap of 2px.
  expect(box.y - (tip.y + tip.height)).toBeGreaterThan(5);
});

test.describe("320px wide", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("a tooltip with one long word stays on the screen", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Long tooltip" }).hover();
    await settled(tooltipOf(page));
    expect(await placeOf(tooltipOf(page))).toEqual(inPlace);
  });
});

for (const { screen, width, host } of [
  { screen: "a 320px screen", width: 320, host: "" },
  { screen: "a phone with its text at 200%", width: 390, host: "html { font-size: 200% }" },
]) {
  test.describe(screen, () => {
    test.use({ viewport: { width, height: 664 } });

    test("a popover and a preview card with one long word stay on the screen", async ({ page }) => {
      test.fail(
        true,
        "Remove this once popupClasses.surface has max-w-(--available-width) wrap-break-word.",
      );
      await open(page, { host });
      await page.getByRole("button", { name: "Long popover" }).click();
      await settled(popoverOf(page));
      const popover = await placeOf(popoverOf(page));
      await page.keyboard.press("Escape");
      await page.getByRole("link", { name: "Long preview" }).hover();
      await settled(previewOf(page));
      const previewCard = await placeOf(previewOf(page));
      expect({ popover, previewCard }).toEqual({ popover: inPlace, previewCard: inPlace });
    });
  });
}

test.describe("forced colours", () => {
  test.use({ forcedColors: "active", viewport: { width: 640, height: 640 } });

  test("a tooltip has an edge", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Long tooltip" }).hover();
    await settled(tooltipOf(page));
    const edge = await tooltipOf(page).evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        width: s.borderWidth,
        style: s.borderStyle,
        shows: s.borderColor !== s.backgroundColor,
      };
    });
    expect(edge).toEqual({ width: "1px", style: "solid", shows: true });
  });
});

for (const how of ["mouse", "keyboard"]) {
  test(`focusableWhenDisabled shows a disabled button's tooltip to the ${how}`, async ({
    page,
  }) => {
    await open(page);
    const button = page.getByRole("button", { name: "Publish" });
    await expect(button).toBeDisabled();
    if (how === "mouse") {
      await button.hover({ force: true });
    } else {
      await page.getByRole("button", { name: "Long tooltip" }).focus();
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
    }
    await expect(tooltipOf(page).filter({ hasText: "Add a title first" })).toBeVisible();
  });
}
