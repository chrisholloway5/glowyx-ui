import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("combobox");

const frameOf = (page: Page, id: string) => page.getByTestId(id).locator("..");
const part = (page: Page, id: string, slot: string) =>
  frameOf(page, id).locator(`[data-slot=combobox-${slot}]`);

const box = (locator: Locator) =>
  locator.evaluate((el) => {
    const { left, right, width, height } = el.getBoundingClientRect();
    return { left, right, width, height };
  });

/** Computed styles of an element, by their CSS names. */
const css = (locator: Locator, ...names: string[]) =>
  locator.evaluate(
    (el, wanted) => wanted.map((name) => getComputedStyle(el).getPropertyValue(name)),
    names,
  );

/** How far a frame's arrow ends from the frame's own end. */
async function arrowInset(frame: Locator, arrow: Locator) {
  return (await box(frame)).right - (await box(arrow)).right;
}

for (const [size, height, inset] of [
  ["sm", 32, 11],
  ["md", 40, 13],
  ["lg", 44, 17],
] as const) {
  test(`size ${size} is as tall as Button's, with buttons of at least 24px`, async ({ page }) => {
    await open(page);
    expect((await box(frameOf(page, size))).height).toBe(height);
    expect((await box(page.getByTestId(`button-${size}`))).height).toBe(height);
    for (const slot of ["clear", "trigger"]) {
      const button = await box(part(page, size, slot));
      expect(button.width, slot).toBeGreaterThanOrEqual(24);
      expect(button.height, slot).toBeGreaterThanOrEqual(24);
      expect(button.height, slot).toBeLessThanOrEqual(height - 6);
    }
    // The text starts and the arrow ends at the same distance from the frame's edges.
    const [start] = await css(page.getByTestId(size), "padding-inline-start");
    expect(1 + Number.parseFloat(start as string)).toBe(inset);
    const arrow = part(page, size, "trigger").locator("svg");
    expect(await arrowInset(frameOf(page, size), arrow)).toBeCloseTo(inset, 1);
  });
}

test("is 40px tall by default, and its arrow lines up with Select's", async ({ page }) => {
  await open(page);
  expect((await box(frameOf(page, "default"))).height).toBe(40);
  const select = page.getByTestId("select");
  expect(
    await arrowInset(frameOf(page, "default"), part(page, "default", "trigger").locator("svg")),
  ).toBeCloseTo(await arrowInset(select, select.locator("svg")), 1);
});

test("its icons sit in the middle, in an app without a reset", async ({ page }) => {
  await open(page);
  const middle = (locator: Locator) =>
    locator.evaluate((el) => {
      const { top, height } = el.getBoundingClientRect();
      return top + height / 2;
    });
  for (const size of ["sm", "md", "lg"]) {
    const frame = await middle(frameOf(page, size));
    for (const slot of ["clear", "trigger"]) {
      const icon = part(page, size, slot).locator("svg");
      expect(await css(icon, "display"), `${size} ${slot}`).toEqual(["block"]);
      expect(await middle(icon), `${size} ${slot}`).toBeCloseTo(frame, 1);
    }
  }
  await part(page, "default", "trigger").click();
  const chosen = page.getByRole("option", { name: "Lisbon" });
  await expect(page.locator("[data-slot=combobox-content]")).toHaveCSS("scale", "none");
  const tick = chosen.locator("svg");
  expect(await css(tick, "display")).toEqual(["block"]);
  expect(await middle(tick)).toBeCloseTo(await middle(chosen), 1);
});

test("a value too long for the field ends in an ellipsis", async ({ page }) => {
  await open(page);
  expect(await css(page.getByTestId("default"), "text-overflow")).toEqual(["ellipsis"]);
});

test("a height and corners of the caller's own win", async ({ page }) => {
  await open(page, { host: ".h-9 { height: 36px } .rounded-none { border-radius: 0 }" });
  const frame = frameOf(page, "own-height");
  expect((await box(frame)).height).toBe(36);
  expect(await css(frame, "border-start-start-radius")).toEqual(["0px"]);
  expect(await css(page.getByTestId("own-height"), "border-start-start-radius")).toEqual(["0px"]);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the fill of an autofilled input follows the frame's start corners, ${dir}`, async ({
    page,
  }) => {
    await open(page, { dir });
    const [radius] = await css(frameOf(page, "default"), "border-start-start-radius");
    expect(radius).not.toBe("0px");
    const sides = dir === "ltr" ? ["left", "right"] : ["right", "left"];
    const corners = sides.flatMap((side) => [
      `border-top-${side}-radius`,
      `border-bottom-${side}-radius`,
    ]);
    expect(await css(page.getByTestId("default"), ...corners)).toEqual([
      radius,
      radius,
      "0px",
      "0px",
    ]);
  });
}

test("a read-only one is shaded and can't be cleared, keeps its width and still opens", async ({
  page,
}) => {
  await open(page);
  const muted = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.background = "var(--muted)";
    return getComputedStyle(probe).backgroundColor;
  });
  expect(await css(frameOf(page, "read-only"), "background-color")).toEqual([muted]);
  expect(await css(frameOf(page, "default"), "background-color")).not.toEqual([muted]);
  await expect(part(page, "read-only", "clear")).toBeHidden();
  await expect(part(page, "default", "clear")).toBeVisible();
  expect(await box(page.getByTestId("read-only"))).toEqual(await box(page.getByTestId("default")));
  await part(page, "read-only", "trigger").click();
  await page.getByRole("option", { name: "Porto" }).click();
  await expect(page.getByTestId("read-only")).toHaveValue("Lisbon");
});

test("a disabled one is dimmed once and has no hand cursor, in a disabled fieldset too", async ({
  page,
}) => {
  await open(page);
  for (const id of ["disabled", "in-fieldset"]) {
    expect(await css(frameOf(page, id), "opacity", "cursor"), id).toEqual(["0.5", "not-allowed"]);
    expect(await css(page.getByTestId(id), "opacity", "cursor"), id).toEqual(["1", "not-allowed"]);
    for (const slot of ["clear", "trigger"]) {
      const button = part(page, id, slot);
      expect(await css(button, "opacity", "cursor"), `${id} ${slot}`).toEqual(["1", "not-allowed"]);
    }
  }
});

test.describe("on a phone turned sideways", () => {
  test.use({ viewport: { width: 750, height: 340 }, hasTouch: true, isMobile: true });

  test("the text is 16px, so iOS doesn't zoom in on focus", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const size of ["sm", "md", "lg"]) {
      expect(await css(page.getByTestId(size), "font-size"), size).toEqual(["16px"]);
    }
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in forced colours, ${colorScheme}`, () => {
    test.use({ forcedColors: "active", colorScheme, viewport: { width: 800, height: 900 } });

    /** What a system colour computes to. */
    const system = (page: Page, name: string) =>
      page.evaluate((color) => {
        const probe = document.body.appendChild(document.createElement("div"));
        probe.style.color = color;
        return getComputedStyle(probe).color;
      }, name);

    test("an invalid one has a border of its own", async ({ page }) => {
      await open(page);
      const border = ["border-top-width", "border-top-style"];
      expect(await css(frameOf(page, "default"), ...border)).toEqual(["1px", "solid"]);
      expect(await css(frameOf(page, "invalid"), ...border)).toEqual(["2px", "dashed"]);
    });

    test("the open list stands clear of the focus outline", async ({ page }) => {
      await open(page);
      await part(page, "default", "trigger").click();
      const list = page.locator("[data-slot=combobox-content]");
      await expect(list).toHaveCSS("scale", "none");
      const frame = frameOf(page, "default");
      await expect(frame).toHaveCSS("outline-style", "solid");
      const outline = await css(frame, "outline-width", "outline-offset");
      const reach = outline.reduce((sum, length) => sum + Number.parseFloat(length), 0);
      const top = await list.evaluate((el) => el.getBoundingClientRect().top);
      const bottom = await frame.evaluate((el) => el.getBoundingClientRect().bottom);
      expect(reach).toBeGreaterThan(0);
      expect(top - bottom - reach).toBeGreaterThanOrEqual(2);
    });

    test("a disabled one is GrayText, edge, text and arrow", async ({ page }) => {
      await open(page);
      const gray = await system(page, "GrayText");
      for (const id of ["disabled", "in-fieldset"]) {
        expect(await css(frameOf(page, id), "border-top-color", "opacity"), id).toEqual([
          gray,
          "1",
        ]);
        expect(await css(page.getByTestId(id), "color"), id).toEqual([gray]);
        const arrow = part(page, id, "trigger").locator("svg");
        expect(await css(arrow, "stroke"), id).toEqual([gray]);
      }
      expect(await css(frameOf(page, "default"), "border-top-color")).not.toEqual([gray]);
    });

    test("the chosen option has a mark that shows", async ({ page }) => {
      await open(page);
      await part(page, "default", "trigger").click();
      const chosen = page.getByRole("option", { name: "Lisbon" });
      const mark = chosen.locator("[data-slot=combobox-item-indicator] svg");
      await expect(mark).toBeVisible();
      await expect(page.locator("[data-slot=combobox-item-indicator]")).toHaveCount(1);
      expect(await css(mark, "stroke")).toEqual(await css(chosen, "color"));
    });
  });
}
