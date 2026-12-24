import { expect, type Page, test } from "@playwright/test";
import { fixture, srOnly } from "./support.js";

const open = fixture("button", srOnly);

/** The box of the only element that `selector` finds in the part with this test id. */
async function box(page: Page, id: string, selector: string) {
  const found = await page.getByTestId(id).locator(selector).boundingBox();
  if (!found) throw new Error(`${selector} in ${id} has no box`);
  return found;
}

const spinner = "[data-slot=button-spinner]";
const filled = ["default", "secondary", "destructive"];

/** The text colour, opacity and drawn edge of the button with this test id. */
function look(page: Page, id: string) {
  return page.getByTestId(id).evaluate((el) => {
    const own = getComputedStyle(el);
    // A filled variant draws its edge inside itself, so that it takes no room.
    const inside = getComputedStyle(el, "::before");
    const line = [own, inside].find(
      (s) => s.content !== "none" && s.borderTopWidth === "1px" && s.borderTopStyle === "solid",
    );
    return { color: own.color, opacity: own.opacity, edge: line?.borderTopColor };
  });
}

test.describe("a loading button", () => {
  /** The room between the spinner and the label, and which of them comes first from the left. */
  async function order(page: Page, id: string) {
    const mark = await box(page, id, spinner);
    const label = await box(page, id, "span");
    return mark.x < label.x
      ? { first: "spinner", gap: label.x - mark.x - mark.width }
      : { first: "label", gap: mark.x - label.x - label.width };
  }

  test.use({ reducedMotion: "reduce" });

  test("shows its spinner ahead of its label, a gap apart", async ({ page }) => {
    await open(page);
    const plain = await order(page, "loading");
    expect(plain.first).toBe("spinner");
    expect(plain.gap).toBeCloseTo(8, 0);
    const wide = await order(page, "loading-gap");
    expect(wide.first).toBe("spinner");
    expect(wide.gap).toBeCloseTo(24, 0);
    expect((await order(page, "loading-reversed")).first).toBe("label");
  });

  test("starts from the right in right-to-left text", async ({ page }) => {
    await open(page, { dir: "rtl" });
    expect((await order(page, "loading")).first).toBe("label");
    expect((await order(page, "loading-reversed")).first).toBe("spinner");
  });

  for (const size of ["icon-xs", "icon-sm", "icon", "icon-lg"]) {
    test(`${size} keeps its size, with the spinner where the icon was`, async ({ page }) => {
      await open(page);
      const rest = await page.getByTestId(size).boundingBox();
      const button = await page.getByTestId(`${size}-loading`).boundingBox();
      if (!rest || !button) throw new Error(`${size} has no box`);
      expect(button.width).toBe(rest.width);
      expect(button.height).toBe(rest.height);
      const mark = await box(page, `${size}-loading`, spinner);
      const icon = await box(page, size, "svg");
      expect(icon.width).toBe(size === "icon-xs" ? 14 : 16);
      expect(mark.width).toBe(icon.width);
      expect(mark.x - button.x).toBeCloseTo(icon.x - rest.x, 1);
      expect(mark.y - button.y).toBeCloseTo(icon.y - rest.y, 1);
    });
  }
});

test("the spinner stands in for the icon beside a label, which still names the button", async ({
  page,
}) => {
  await open(page);
  const rest = await page.getByTestId("with-icon").boundingBox();
  const loading = await page.getByTestId("with-icon-loading").boundingBox();
  expect(loading?.width).toBe(rest?.width);
  await expect(page.getByTestId("with-icon-loading")).toHaveAccessibleName("Sign in with GitHub");
});

test("a button's hidden text stays in a scrolling container", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("scroller").getByText("Remove row")).toHaveCount(2);
  // Escaped, it would make the page as tall as the scroller's 3000px of content.
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(2000);
});

test("a button passes under a sticky header", async ({ page }) => {
  await open(page, { host: "body { min-height: 3000px }" });
  const ids = ["default", "outline", "filled-link", "icon-filled"];
  const onTop = await page.evaluate((found) => {
    // With no z-index it is only above what isn't positioned itself.
    const header = document.createElement("header");
    header.style.cssText = "position: sticky; top: 0; height: 100px; background: gold";
    document.body.prepend(header);
    return found.map((id) => {
      const button = document.querySelector(`[data-testid=${id}]`);
      if (!button) throw new Error(`no ${id}`);
      window.scrollTo(0, button.getBoundingClientRect().top + window.scrollY - 30);
      const { left, top, width, height } = button.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + height / 2)?.tagName;
    });
  }, ids);
  expect(onTop).toEqual(ids.map(() => "HEADER"));
});

/** The fill of the button with this test id and what a press lays over it, once they stand still. */
async function fill(page: Page, id: string) {
  return page.getByTestId(id).evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
    const { backgroundColor, boxShadow, textDecorationLine } = getComputedStyle(el);
    const press = /[^,]*\([^)]*\)[^,]* 0px 0px 0px 999px inset/.exec(boxShadow)?.[0].trim();
    // An icon has nothing to underline.
    const underline = el.textContent ? textDecorationLine : "none";
    return { fill: `${backgroundColor} ${underline}`, press };
  });
}

/** `fill` at rest, under the mouse and pressed. */
async function states(page: Page, id: string) {
  await page.mouse.move(0, 0);
  const rest = await fill(page, id);
  await page.getByTestId(id).hover({ force: true });
  const hover = await fill(page, id);
  await page.mouse.down();
  const pressed = await fill(page, id);
  await page.mouse.up();
  return { rest, hover, pressed };
}

for (const dark of [false, true]) {
  const theme = dark ? "dark" : "light";
  test(`each variant shows a pointer and a press in the ${theme} theme`, async ({ page }) => {
    await open(page, { dark });
    for (const id of [...filled, "outline", "ghost", "link", "icon-link", "filled-link"]) {
      const { rest, hover, pressed } = await states(page, id);
      expect(hover.fill, id).not.toBe(rest.fill);
      expect([rest.press, hover.press], id).toEqual([undefined, undefined]);
      expect(pressed, id).toEqual({ fill: hover.fill, press: expect.any(String) });
    }
  });
}

test("a button out of use answers neither", async ({ page }) => {
  await open(page);
  const fieldset = [...filled, "outline", "ghost", "link", "loading"].map((id) => `fieldset-${id}`);
  for (const id of ["disabled", "disabled-focusable", "loading", "disabled-link", ...fieldset]) {
    const { rest, hover, pressed } = await states(page, id);
    expect([hover, pressed], id).toEqual([rest, rest]);
  }
});

test("a disabled fieldset dims the buttons in it", async ({ page }) => {
  await open(page);
  for (const id of ["disabled", "fieldset-default", "fieldset-outline"]) {
    await expect(page.getByTestId(id), id).toHaveCSS("opacity", "0.5");
    await expect(page.getByTestId(id), id).toHaveCSS("cursor", "not-allowed");
  }
  await expect(page.getByTestId("fieldset-loading")).toHaveCSS("opacity", "1");
  await expect(page.getByTestId("fieldset-loading")).toHaveCSS("cursor", "progress");
});

test("the caller's own fills stay under a pointer and a press", async ({ page }) => {
  await open(page, {
    host: ".own-colours { background: rgb(0, 153, 102) } .own-colours:hover { background: rgb(0, 122, 85) }",
  });
  const { rest, hover, pressed } = await states(page, "own-colours");
  expect(rest.fill).toContain("rgb(0, 153, 102)");
  expect(hover.fill).toContain("rgb(0, 122, 85)");
  expect(pressed).toEqual({ fill: hover.fill, press: expect.any(String) });
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("each variant shows a press, and no hover", async ({ page }) => {
    await open(page);
    for (const id of [...filled, "outline", "ghost", "link", "icon-link"]) {
      const { rest, hover, pressed } = await states(page, id);
      expect(hover, id).toEqual(rest);
      expect(pressed, id).toEqual({ fill: rest.fill, press: expect.any(String) });
    }
  });
});

test.describe("in forced colours", () => {
  /** The size of each variant's button. */
  async function sizes(page: Page) {
    const found: Record<string, unknown> = {};
    for (const id of [...filled, "outline", "ghost", "link", "filled-link", "icon-filled"]) {
      const b = await page.getByTestId(id).boundingBox();
      found[id] = [b?.width, b?.height];
    }
    return found;
  }

  for (const colorScheme of ["light", "dark"] as const) {
    test(`a filled button has an edge, at the size it always is (${colorScheme})`, async ({
      browser,
    }) => {
      const usual = await browser.newPage({ colorScheme });
      await open(usual, { dark: colorScheme === "dark" });
      const expected = await sizes(usual);
      await usual.close();

      const page = await browser.newPage({ colorScheme, forcedColors: "active" });
      await open(page, { dark: colorScheme === "dark" });
      expect(await sizes(page)).toEqual(expected);
      for (const id of [...filled, "outline", "filled-link", "icon-filled"]) {
        const { color, edge } = await look(page, id);
        expect(edge, id).toBe(color);
      }
      // These two have no edge in any colours: Pagination tells its current page by having one.
      for (const id of ["ghost", "link"]) expect((await look(page, id)).edge, id).toBeUndefined();
      await page.close();
    });

    test(`an edge lights up under the pointer, but not on a disabled button (${colorScheme})`, async ({
      browser,
    }) => {
      const page = await browser.newPage({ colorScheme, forcedColors: "active" });
      await open(page);
      for (const id of [...filled, "outline", "filled-link"]) {
        const rest = (await look(page, id)).edge;
        await page.getByTestId(id).hover();
        await expect.poll(async () => (await look(page, id)).edge, id).not.toBe(rest);
      }
      for (const id of ["disabled", "disabled-outline", "fieldset-default", "fieldset-outline"]) {
        const rest = (await look(page, id)).edge;
        await page.getByTestId(id).hover({ force: true });
        await page.waitForTimeout(200);
        expect((await look(page, id)).edge, id).toBe(rest);
      }
      await page.close();
    });

    test(`a disabled button is grey, at full strength (${colorScheme})`, async ({ browser }) => {
      const page = await browser.newPage({ colorScheme, forcedColors: "active" });
      await open(page);
      const [grey, text] = await page.evaluate(() =>
        ["GrayText", "ButtonText"].map((color) => {
          const probe = document.body.appendChild(document.createElement("i"));
          probe.style.color = color;
          const seen = getComputedStyle(probe).color;
          probe.remove();
          return seen;
        }),
      );
      expect(grey).not.toBe(text);
      for (const id of [
        "disabled",
        "disabled-focusable",
        "disabled-outline",
        "fieldset-default",
        "fieldset-outline",
      ]) {
        expect(await look(page, id), id).toEqual({ color: grey, edge: grey, opacity: "1" });
      }
      // A loading button isn't dimmed in ordinary colours either.
      expect((await look(page, "loading")).color).toBe(text);
      await page.close();
    });
  }
});
