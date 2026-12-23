import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("button");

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
      expect(mark.width).toBe(icon.width);
      expect(mark.x - button.x).toBeCloseTo(icon.x - rest.x, 1);
      expect(mark.y - button.y).toBeCloseTo(icon.y - rest.y, 1);
    });
  }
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

/** The fill of the button with this test id, once its transition is over. */
async function fill(page: Page, id: string) {
  return page.getByTestId(id).evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
    return getComputedStyle(el).backgroundColor;
  });
}

for (const dark of [false, true]) {
  const theme = dark ? "dark" : "light";
  for (const variant of ["default", "secondary", "outline", "ghost", "destructive"]) {
    test(`${variant} shows a pointer and a press in the ${theme} theme`, async ({ page }) => {
      await open(page, { dark });
      const rest = await fill(page, variant);
      await page.getByTestId(variant).hover();
      const hover = await fill(page, variant);
      await page.mouse.down();
      const pressed = await fill(page, variant);
      expect(new Set([rest, hover, pressed]).size, `${rest}, ${hover}, ${pressed}`).toBe(3);
    });
  }
}

for (const id of ["disabled", "disabled-focusable", "loading"]) {
  test(`a button that is ${id} answers neither`, async ({ page }) => {
    await open(page);
    const rest = await fill(page, id);
    await page.getByTestId(id).hover({ force: true });
    expect(await fill(page, id)).toBe(rest);
    await page.mouse.down();
    expect(await fill(page, id)).toBe(rest);
  });
}

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a link button is underlined while it is pressed", async ({ page }) => {
    await open(page);
    const link = page.getByTestId("link");
    await expect(link).toHaveCSS("text-decoration-line", "none");
    await link.hover();
    await expect(link).toHaveCSS("text-decoration-line", "none");
    await page.mouse.down();
    await expect(link).toHaveCSS("text-decoration-line", "underline");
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
      for (const id of ["disabled", "disabled-focusable", "disabled-outline"]) {
        expect(await look(page, id), id).toEqual({ color: grey, edge: grey, opacity: "1" });
      }
      // A loading button isn't dimmed in ordinary colours either.
      expect((await look(page, "loading")).color).toBe(text);
      await page.close();
    });
  }
});
