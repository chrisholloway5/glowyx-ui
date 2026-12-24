import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("ranges");

const part = (page: Page, testId: string, slot: string) =>
  page.getByTestId(testId).locator(`[data-slot=${slot}]`);

const css = (locator: Locator, property: string) =>
  locator.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);

/** The width and the colour of the edge that a slider's track draws in forced colours. */
const edge = (track: Locator) =>
  track.evaluate((el) => {
    const { borderTopWidth, borderTopColor } = getComputedStyle(el, "::before");
    return [borderTopWidth, borderTopColor];
  });

/** What a colour computes to on this page: a token or a system colour. */
const resolved = (page: Page, colour: string) =>
  page.evaluate((value) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = value;
    document.body.append(probe);
    const { backgroundColor } = getComputedStyle(probe);
    probe.remove();
    return backgroundColor;
  }, colour);

const middle = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("The element isn't drawn");
  return box.x + box.width / 2;
};

test("each kind of slider is named where a screen reader reads it", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("low")).toMatchAriaSnapshot(`
    - group:
      - slider "Low": "20"
  `);
  await expect(page.getByTestId("labelled-by")).toMatchAriaSnapshot(`
    - group:
      - slider "Contrast": "60"
  `);
  await expect(page.getByTestId("labelled")).toMatchAriaSnapshot(`
    - group "Zoom":
      - text: Zoom
      - status: "40"
      - slider "Zoom": "40"
  `);
  await expect(page.getByTestId("range")).toMatchAriaSnapshot(`
    - group "Price":
      - slider "Minimum price": "20"
      - slider "Maximum price": "80"
  `);
  // A snapshot matches when it leaves something out, so say that the name isn't read twice.
  await expect(page.getByTestId("low")).not.toHaveAttribute("aria-label");
});

test("a slider goes back with its form, after a reset button and after a form action", async ({
  page,
}) => {
  await open(page);
  const thumb = page.getByTestId("reset").locator("[data-slot=slider-thumb]").nth(1);
  const before = await middle(thumb);
  await page.getByRole("slider", { name: "To" }).press("End");
  expect(await middle(thumb)).toBeGreaterThan(before + 20);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("slider", { name: "To" })).toHaveValue("80");
  expect(await middle(thumb)).toBeCloseTo(before, 0);

  const tip = page.getByRole("slider", { name: "Tip" });
  await tip.press("End");
  await expect(tip).toHaveValue("100");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(tip).toHaveValue("10");
});

test("a focused slider keeps the focus when its form resets, and its keys go on working", async ({
  page,
}) => {
  await open(page);
  const tip = page.getByRole("slider", { name: "Tip" });
  await tip.press("End");
  await page.getByTestId("action").evaluate((el: HTMLFormElement) => el.requestSubmit());
  await expect(tip).toHaveValue("10");
  await expect(tip).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(tip).toHaveValue("11");

  const from = page.getByRole("slider", { name: "From" });
  await from.press("ArrowRight");
  await page.getByTestId("reset").evaluate((el: HTMLFormElement) => el.reset());
  await expect(from).toHaveValue("20");
  await expect(from).toBeFocused();
});

for (const [name, kind] of [
  ["owned", "a controlled"],
  ["own", "an uncontrolled"],
] as const) {
  test(`${kind} slider that is being dragged stays with the pointer when its form resets`, async ({
    page,
  }) => {
    await open(page);
    const form = page.getByTestId(name);
    const slider = page.getByRole("slider", { name, exact: true });
    await form.scrollIntoViewIfNeeded();
    const box = await part(page, name, "slider-control").boundingBox();
    if (!box) throw new Error("The slider isn't drawn");
    const move = (share: number) =>
      page.mouse.move(box.x + box.width * share, box.y + box.height / 2, { steps: 4 });
    await move(0.4);
    await page.mouse.down();
    await move(0.6);
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(50);
    // React resets a form like this when its action has finished. Two frames later it has rendered.
    await form.evaluate(async (el: HTMLFormElement) => {
      el.reset();
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    });
    await move(0.9);
    const value = await slider.inputValue();
    expect(Number(value)).toBeGreaterThan(85);
    await page.mouse.up();
    await expect(form.locator("output")).toHaveText(value);
    await expect(slider).toHaveValue(value);
    expect(await form.evaluate((el: HTMLFormElement) => new FormData(el).get("level"))).toBe(value);
    // The next reset, with nobody dragging, counts again.
    await form.evaluate((el: HTMLFormElement) => el.reset());
    await expect(slider).toHaveValue(name === "own" ? "20" : value);
  });
}

test("an invalid slider has a red thumb, and focus still shows on it", async ({ page }) => {
  await open(page);
  const thumb = part(page, "invalid", "slider-thumb");
  const red = await resolved(page, "var(--destructive)");
  expect(await css(part(page, "low", "slider-thumb"), "border-top-color")).not.toBe(red);
  expect(await css(thumb, "border-top-color")).toBe(red);
  const atRest = await css(thumb, "box-shadow");
  expect(atRest).toContain("0px 0px 0px 3px");
  expect(atRest).not.toBe(await css(part(page, "low", "slider-thumb"), "box-shadow"));

  await page.getByRole("slider", { name: "Volume" }).press("ArrowRight");
  // The ring at full strength, clear of the thumb by the 2px offset every focused thumb has.
  await expect.poll(() => css(thumb, "box-shadow")).toContain(`${red} 0px 0px 0px 5px`);
  expect(await css(thumb, "border-top-color")).toBe(red);
});

const headers = [
  ["labelled", "slider"],
  ["progress-labelled", "progress"],
  ["icon", "slider"],
  ["wrapped", "slider"],
  ["progress-wrapped", "progress"],
] as const;

test("a label's first line and its value's stand on one baseline", async ({ page }) => {
  await open(page);
  /** Where the first line's baseline is: an empty inline block before the text stands on it. */
  const baseline = (locator: Locator) =>
    locator.evaluate((el) => {
      const words = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
      if (!words) throw new Error("The element has no text");
      const mark = document.createElement("span");
      mark.style.display = "inline-block";
      const text = document.createElement("span");
      words.replaceWith(text);
      text.append(mark, words);
      return mark.getBoundingClientRect().bottom;
    });
  for (const [testId, component] of headers) {
    const label = await baseline(part(page, testId, `${component}-label`));
    const value = await baseline(part(page, testId, `${component}-value`));
    expect(value, testId).toBeCloseTo(label, 2);
  }
});

/** Each line of an element's text, and not its box. */
const lines = (locator: Locator) =>
  locator.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].map(({ top, right }) => ({ top, right }));
  });

test("a value ends where its track ends, whatever the label or the value needs", async ({
  page,
}) => {
  await open(page);
  const price = await lines(part(page, "wrapped", "slider-value"));
  expect(
    new Set(price.map(({ top }) => top)).size,
    "a price range on several lines",
  ).toBeGreaterThan(1);
  for (const [testId, component] of [
    ...headers,
    ["unbroken", "slider"],
    ["progress-unbroken", "progress"],
  ] as const) {
    const track = await part(page, testId, `${component}-track`).boundingBox();
    if (!track) throw new Error("The track isn't drawn");
    for (const { right } of await lines(part(page, testId, `${component}-value`))) {
      expect(Math.abs(right - (track.x + track.width)), testId).toBeLessThanOrEqual(1);
    }
  }
});

test("a value wraps before a label's word breaks, and stops at a readable width", async ({
  page,
}) => {
  await open(page);
  for (const [testId, component] of [
    ["word", "slider"],
    ["progress-word", "progress"],
  ] as const) {
    const count = async (slot: string) =>
      new Set((await lines(part(page, testId, slot))).map(({ top }) => top)).size;
    expect(await count(`${component}-value`), testId).toBeGreaterThan(1);
    expect(await count(`${component}-label`), testId).toBe(1);
  }
  // A long label can wrap at its spaces, so the value isn't squeezed to a word a line.
  const value = await part(page, "wrapped", "slider-value").boundingBox();
  expect(value?.width).toBeGreaterThanOrEqual(80);
});

test("a value takes the width that its own class gives it", async ({ page }) => {
  // What these classes are in the user's own Tailwind.
  await open(page, {
    host: ".w-full { width: 100% } .w-32 { width: 8rem } .flex-1 { flex: 1 } .text-center { text-align: center }",
  });
  const box = async (testId: string, slot: string) => {
    const found = await part(page, testId, slot).boundingBox();
    if (!found) throw new Error("The element isn't drawn");
    return found;
  };
  for (const [prefix, component] of [
    ["", "slider"],
    ["progress-", "progress"],
  ] as const) {
    const track = await box(`${prefix}alone`, `${component}-track`);
    const alone = await box(`${prefix}alone`, `${component}-value`);
    expect(alone.width, `${component}: w-full`).toBeCloseTo(track.width, 1);
    const wide = await box(`${prefix}wide`, `${component}-value`);
    expect(wide.width, `${component}: w-32`).toBeCloseTo(128, 1);
    const label = await box(`${prefix}filling`, `${component}-label`);
    const filling = await box(`${prefix}filling`, `${component}-value`);
    expect(filling.width, `${component}: flex-1`).toBeCloseTo(track.width - label.width - 12, 1);
  }
});

test("tracks, fills and thumbs are square at radius 0 and round by default", async ({ page }) => {
  const parts = [
    ["low", "slider-track"],
    ["low", "slider-range"],
    ["low", "slider-thumb"],
    ["progress-low", "progress-track"],
    ["progress-low", "progress-indicator"],
  ] as const;
  await open(page);
  for (const [testId, slot] of parts) {
    const el = part(page, testId, slot);
    const { height } = (await el.boundingBox()) ?? { height: 0 };
    const radius = Number.parseFloat(await css(el, "border-top-left-radius"));
    expect(radius, slot).toBeGreaterThanOrEqual(height / 2);
  }
  await open(page, { host: ":root { --radius: 0px }" });
  for (const [testId, slot] of parts) {
    expect(await css(part(page, testId, slot), "border-top-left-radius"), slot).toBe("0px");
  }
});

test("tracks, fills and thumbs keep their colours on paper", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  for (const [testId, slot] of [
    ["low", "slider-track"],
    ["low", "slider-range"],
    ["low", "slider-thumb"],
    ["progress-low", "progress-track"],
    ["progress-low", "progress-indicator"],
  ] as const) {
    expect(await css(part(page, testId, slot), "print-color-adjust"), slot).toBe("exact");
  }
});

for (const dark of [false, true]) {
  test(`on paper an empty bar is an outline, from ${dark ? "dark" : "light"} mode`, async ({
    page,
  }) => {
    await open(page, { dark });
    await page.emulateMedia({ media: "print" });
    const edge = await resolved(page, "var(--input)");
    for (const testId of ["progress-low", "progress-full"]) {
      const track = part(page, testId, "progress-track");
      expect(await css(track, "background-color")).toBe("rgba(0, 0, 0, 0)");
      expect(await css(track, "border-top-width")).toBe("1px");
      expect(await css(track, "border-top-color")).toBe(edge);
      const outer = await track.boundingBox();
      const fill = await part(page, testId, "progress-indicator").boundingBox();
      if (!outer || !fill) throw new Error("The bar isn't drawn");
      expect(fill.height).toBe(outer.height - 2);
      expect(fill.y).toBe(outer.y + 1);
    }
  });
}

test("on paper a bar with no value is striped across the track, not caught in mid-slide", async ({
  page,
}) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  const fill = part(page, "progress-busy", "progress-indicator");
  expect(await css(fill, "animation-name")).toBe("none");
  expect(await css(fill, "mask-image")).toContain("repeating-linear-gradient");
  const track = await part(page, "progress-busy", "progress-track").boundingBox();
  await expect.poll(async () => (await fill.boundingBox())?.width).toBe((track?.width ?? 0) - 2);
});

test("in a right-to-left page with DirectionProvider, the pointer, the arrow keys and the thumb agree", async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  const slider = page.getByRole("slider", { name: "Directed" });
  const thumb = part(page, "directed", "slider-thumb");
  const control = part(page, "directed", "slider-control");
  const box = await control.boundingBox();
  if (!box) throw new Error("The slider isn't drawn");
  const press = (share: number) =>
    control.click({ position: { x: box.width * share, y: box.height / 2 } });

  await press(0.1);
  expect(Number(await slider.inputValue())).toBeGreaterThan(85);
  expect(Math.abs((await middle(thumb)) - (box.x + box.width * 0.1))).toBeLessThanOrEqual(3);
  // The fill runs from the right edge to the thumb.
  const range = await part(page, "directed", "slider-range").boundingBox();
  expect(Math.abs((range?.x ?? 0) - (await middle(thumb)))).toBeLessThanOrEqual(1);

  await press(0.5);
  const value = Number(await slider.inputValue());
  const before = await middle(thumb);
  for (let i = 0; i < 5; i++) await slider.press("ArrowLeft");
  await expect(slider).toHaveValue(String(value + 5));
  expect(await middle(thumb)).toBeLessThan(before - 5);
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue(String(value + 4));
});

for (const forcedColors of ["none", "active"] as const) {
  test.describe(`without motion, forced colours ${forcedColors}`, () => {
    test.use({ forcedColors, reducedMotion: "reduce" });

    test("a bar with no value is striped, so it doesn't pass for a finished one", async ({
      page,
    }) => {
      await open(page);
      const mask = (testId: string) => css(part(page, testId, "progress-indicator"), "mask-image");
      expect(await mask("progress-busy")).toContain("repeating-linear-gradient");
      expect(await mask("progress-full")).toBe("none");
      expect(await css(part(page, "progress-busy", "progress-indicator"), "opacity")).toBe(
        forcedColors === "active" ? "1" : "0.7",
      );
      const picture = (testId: string) => part(page, testId, "progress-track").screenshot();
      expect((await picture("progress-busy")).equals(await picture("progress-full"))).toBe(false);
    });
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in forced colours, ${colorScheme}`, () => {
    test.use({
      forcedColors: "active",
      colorScheme,
      viewport: { width: 400, height: 1200 },
    });

    test("tracks have an edge, and fills and thumbs a system colour", async ({ page }) => {
      await open(page);
      const [line, chosen, button] = await Promise.all(
        ["CanvasText", "Highlight", "ButtonText"].map((colour) => resolved(page, colour)),
      );
      const track = part(page, "progress-low", "progress-track");
      expect(await css(track, "border-top-width")).toBe("1px");
      expect(await css(track, "border-top-color")).toBe(line);
      expect(await edge(part(page, "low", "slider-track"))).toEqual(["1px", line]);
      expect(await css(part(page, "low", "slider-range"), "border-top-color")).toBe(line);
      expect(await css(part(page, "low", "slider-range"), "background-color")).toBe(chosen);
      expect(await css(part(page, "progress-low", "progress-indicator"), "background-color")).toBe(
        chosen,
      );
      expect(await css(part(page, "low", "slider-thumb"), "background-color")).toBe(button);
    });

    test("a thumb at either end is flush with the track, whose edge takes no room", async ({
      page,
    }) => {
      await open(page);
      const track = await part(page, "ends", "slider-track").boundingBox();
      const thumbs = part(page, "ends", "slider-thumb");
      const first = await thumbs.first().boundingBox();
      const last = await thumbs.last().boundingBox();
      if (!track || !first || !last) throw new Error("The slider isn't drawn");
      expect(first.x).toBeCloseTo(track.x, 1);
      expect(last.x + last.width).toBeCloseTo(track.x + track.width, 1);
    });

    test("a thumb has a rim in the page's colour, so two that touch stay apart", async ({
      page,
    }) => {
      await open(page);
      const canvas = await resolved(page, "Canvas");
      for (const testId of ["low", "disabled"]) {
        const thumb = part(page, testId, "slider-thumb");
        expect(await css(thumb, "border-top-color"), testId).toBe(canvas);
        expect(await css(thumb, "background-color"), testId).not.toBe(canvas);
      }
    });

    test("a bar's fill is as high as the track is inside its edge", async ({ page }) => {
      await open(page);
      const track = await part(page, "progress-low", "progress-track").boundingBox();
      const fill = await part(page, "progress-low", "progress-indicator").boundingBox();
      expect(fill?.height).toBe((track?.height ?? 0) - 2);
    });

    test("20% and 80% look different, with their thumbs out of the picture", async ({ page }) => {
      await open(page, { host: "[data-slot=slider-thumb] { opacity: 0 }" });
      const picture = (testId: string, slot: string) => part(page, testId, slot).screenshot();
      expect(
        (await picture("low", "slider-track")).equals(await picture("high", "slider-track")),
      ).toBe(false);
      expect(
        (await picture("progress-low", "progress-track")).equals(
          await picture("progress-high", "progress-track"),
        ),
      ).toBe(false);
    });

    test("a disabled slider is grey in every part, and not faded as well", async ({ page }) => {
      await open(page);
      const grey = await resolved(page, "GrayText");
      expect(await css(page.getByTestId("disabled"), "opacity")).toBe("1");
      for (const [slot, property] of [
        ["slider-label", "color"],
        ["slider-value", "color"],
        ["slider-range", "background-color"],
        ["slider-range", "border-top-color"],
        ["slider-thumb", "background-color"],
      ] as const) {
        expect(await css(part(page, "disabled", slot), property), `${slot} ${property}`).toBe(grey);
      }
      expect(await edge(part(page, "disabled", "slider-track"))).toEqual(["1px", grey]);
    });

    test("an invalid thumb is hollow with a dashed edge, focused or not", async ({ page }) => {
      await open(page);
      const thumb = part(page, "invalid", "slider-thumb");
      expect(await css(thumb, "border-top-style")).toBe("dashed");
      expect(await css(thumb, "border-top-color")).toBe(await resolved(page, "ButtonText"));
      expect(await css(thumb, "background-color")).toBe(await resolved(page, "Canvas"));
      const locked = part(page, "invalid-disabled", "slider-thumb");
      expect(await css(locked, "border-top-style")).toBe("dashed");
      expect(await css(locked, "border-top-color")).toBe(await resolved(page, "GrayText"));
      await page.getByRole("slider", { name: "Volume" }).press("ArrowRight");
      expect(await css(thumb, "border-top-style")).toBe("dashed");
      expect(await css(thumb, "outline-style")).toBe("solid");
    });
  });
}
