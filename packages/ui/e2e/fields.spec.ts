import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

/** Input, Textarea, Number Field and Label in an app without Tailwind. */
const open = fixture("fields");

test.describe("sizes", () => {
  test("a field is as high as a button of the same size", async ({ page }) => {
    await open(page);
    const height = (testId: string) =>
      page.getByTestId(testId).evaluate((el) => el.getBoundingClientRect().height);
    for (const [size, high] of [
      ["sm", 32],
      ["md", 40],
      ["lg", 44],
    ] as const) {
      expect.soft(await height(`button-${size}`), `button ${size}`).toBe(high);
      expect.soft(await height(`input-${size}`), `input ${size}`).toBe(high);
      expect
        .soft((await page.getByTestId(`number-field-${size}`).boundingBox())?.height, size)
        .toBe(high);
    }
    expect.soft(await height("input"), "input, no size").toBe(40);
    expect.soft((await page.getByTestId("number-field").boundingBox())?.height, "no size").toBe(40);
  });

  test("the step buttons grow with the field, inside its frame, and are never under 24px", async ({
    page,
  }) => {
    await open(page);
    for (const [testId, side] of [
      ["number-field-sm", 24],
      ["number-field-short", 24],
      ["number-field-md", 32],
      ["number-field-lg", 36],
    ] as const) {
      const frame = page.getByTestId(testId);
      const outer = await frame.boundingBox();
      for (const button of await frame.getByRole("button").all()) {
        const box = await button.boundingBox();
        if (!outer || !box) throw new Error(`${testId} has no box`);
        expect.soft([box.width, box.height], testId).toEqual([side, side]);
        expect.soft(box.y - outer.y, `${testId}, from the top`).toBe(4);
      }
    }
  });

  test("a height in className sets the height of Number Field's frame", async ({ page }) => {
    await open(page);
    expect((await page.getByTestId("number-field-short").boundingBox())?.height).toBe(32);
  });
});

test("Number Field gives way in a narrow row, as Input does", async ({ page }) => {
  await open(page);
  for (const row of ["row-button", "row-two", "row-wrapped", "row-grid"]) {
    const width = await page.getByTestId(row).evaluate((el) => el.scrollWidth);
    expect.soft(width, row).toBe(304);
  }
});

test("className reaches the frame of Number Field and the number in it", async ({ page }) => {
  await open(page, {
    host: `.host-look { background: rgb(1, 2, 3); border-width: 5px; border-radius: 7px;
      padding: 12px 24px; color: rgb(4, 5, 6); font-size: 19px; text-align: end; }`,
  });
  const frame = page.getByTestId("number-field-host");
  await expect(frame).toHaveCSS("border-top-width", "5px");
  // Nothing in front of it draws a second box.
  const group = frame.locator("[data-slot=number-field-group]");
  await expect.soft(group).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect.soft(group).toHaveCSS("border-top-width", "0px");
  await expect.soft(group).toHaveCSS("box-shadow", "none");
  const input = frame.getByRole("textbox");
  await expect.soft(input).toHaveCSS("color", "rgb(4, 5, 6)");
  await expect.soft(input).toHaveCSS("font-size", "19px");
  await expect.soft(input).toHaveCSS("text-align", "end");
  // Padding leaves 6px for the parts: they keep their size, in the middle and inside the frame.
  const outer = await frame.boundingBox();
  for (const part of await frame.locator("input, button").all()) {
    const box = await part.boundingBox();
    if (!outer || !box) throw new Error("a part has no box");
    expect.soft(box.height).toBe(24);
    expect.soft(box.y - outer.y).toBe(8);
  }
});

test("a number that doesn't fit ends in an ellipsis, not in the middle", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("number-field").getByRole("textbox")).toHaveCSS(
    "text-overflow",
    "ellipsis",
  );
});

test("a click on a Label around Number Field goes to its input", async ({ page }) => {
  await open(page);
  const input = page.getByTestId("label-around").getByRole("textbox");
  await page.getByText("Rooms").click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("5");
  // The minus button is after the input in the document, but before it on the screen.
  const [minus, number] = await Promise.all([
    page.getByTestId("label-around").getByRole("button", { name: "Decrease" }).boundingBox(),
    input.boundingBox(),
  ]);
  expect(minus?.x).toBeLessThan(number?.x ?? 0);
});

test("a native disabled fieldset dims Number Field once, as it does Input", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("input-fieldset")).toHaveCSS("opacity", "0.5");
  for (const testId of ["number-field-fieldset", "number-field-fieldset-at-min"]) {
    const frame = page.getByTestId(testId);
    await expect.soft(frame, testId).toHaveCSS("opacity", "0.5");
    for (const button of await frame.getByRole("button").all()) {
      await expect.soft(button, testId).toHaveCSS("opacity", "1");
      await expect.soft(button, testId).toHaveCSS("cursor", "not-allowed");
    }
  }
});

test("a read-only field has the muted background, and no step buttons to press", async ({
  page,
}) => {
  await open(page);
  const muted = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.background = "var(--muted)";
    return getComputedStyle(probe).backgroundColor;
  });
  const frame = page.getByTestId("number-field-read-only");
  for (const field of [
    page.getByTestId("input-read-only"),
    page.getByTestId("textarea-read-only"),
    frame,
  ]) {
    await expect.soft(field).toHaveCSS("background-color", muted);
  }
  await expect.soft(page.getByTestId("input-valid")).not.toHaveCSS("background-color", muted);
  // A file input can't be read-only, and must not look it.
  await expect.soft(page.getByTestId("file-md")).not.toHaveCSS("background-color", muted);

  const steppers = frame.locator("button");
  await expect(steppers).toHaveCount(2);
  for (const stepper of await steppers.all()) await expect.soft(stepper).toBeHidden();
  // Their room stays, so the number doesn't move when a field becomes read-only.
  const left = (field: Locator) =>
    field
      .locator("[data-slot=number-field-input]")
      .evaluate((el) => el.getBoundingClientRect().left);
  expect(await left(frame)).toBe(await left(page.getByTestId("number-field-valid")));
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  const fields = (page: Page, state: string) =>
    [
      ["input", page.getByTestId(`input-${state}`)],
      ["textarea", page.getByTestId(`textarea-${state}`)],
      ["number field", page.getByTestId(`number-field-${state}`)],
    ] as const;

  test("an invalid field has a dashed border, twice as thick", async ({ page }) => {
    await open(page);
    for (const [name, field] of fields(page, "valid"))
      await expect.soft(field, name).toHaveCSS("border", /^1px solid/);
    for (const [name, field] of fields(page, "invalid"))
      await expect.soft(field, name).toHaveCSS("border", /^2px dashed/);
  });

  const grayText = (page: Page) =>
    page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("div"));
      probe.style.color = "GrayText";
      return getComputedStyle(probe).color;
    });

  test("a disabled field is GrayText at full strength", async ({ page }) => {
    await open(page);
    const gray = await grayText(page);
    for (const [name, field] of fields(page, "disabled")) {
      await expect.soft(field, name).toHaveCSS("border-top-color", gray);
      await expect.soft(field, name).toHaveCSS("color", gray);
      await expect.soft(field, name).toHaveCSS("opacity", "1");
    }
    const inside = page.getByTestId("number-field-disabled").locator("input, button");
    await expect(inside).toHaveCount(3);
    for (const part of await inside.all()) {
      await expect.soft(part).toHaveCSS("color", gray);
      await expect.soft(part).toHaveCSS("opacity", "1");
    }
  });

  test("so are Number Field in a disabled fieldset and the button of a file input", async ({
    page,
  }) => {
    await open(page);
    const gray = await grayText(page);
    const frame = page.getByTestId("number-field-fieldset");
    await expect.soft(frame).toHaveCSS("border-top-color", gray);
    await expect.soft(frame).toHaveCSS("color", gray);
    await expect.soft(frame).toHaveCSS("opacity", "1");
    const button = await page.getByTestId("file-disabled").evaluate((el) => {
      const { color, borderTopColor, borderTopWidth } = getComputedStyle(
        el,
        "::file-selector-button",
      );
      return { color, borderTopColor, borderTopWidth };
    });
    expect(button).toEqual({ color: gray, borderTopColor: gray, borderTopWidth: "1px" });
  });

  test("so are a step button at its limit and the label of a disabled control", async ({
    page,
  }) => {
    await open(page);
    const gray = await grayText(page);
    const atMin = page.getByTestId("number-field-at-min").getByRole("button", { name: "Decrease" });
    for (const [name, part] of [
      ["step button", atMin],
      ["label", page.getByTestId("label-disabled")],
      ["label in a disabled field", page.getByTestId("field-label-disabled")],
    ] as const) {
      await expect.soft(part, name).toHaveCSS("color", gray);
      await expect.soft(part, name).toHaveCSS("opacity", "1");
    }
    await expect(page.getByTestId("label")).not.toHaveCSS("color", gray);
  });
});

test.describe("when a form resets", () => {
  const saved = (page: Page, name: string) => page.getByRole("textbox", { name: `Saved ${name}` });

  async function fill(page: Page) {
    await saved(page, "name").fill("Grace");
    await saved(page, "note").fill("Bye");
    await saved(page, "code").fill("GX");
    await saved(page, "guests").fill("7");
  }

  async function expectDefaults(page: Page) {
    await expect(saved(page, "guests")).toHaveValue("2");
    await expect(saved(page, "name")).toHaveValue("Ada");
    await expect(saved(page, "note")).toHaveValue("Hello");
    // Controlled: its owner still has it.
    await expect(saved(page, "code")).toHaveValue("GX");
  }

  test("each field shows what the form then sends, and Enter keeps the focus in the field", async ({
    page,
  }) => {
    await open(page);
    await fill(page);
    await saved(page, "guests").press("Enter");
    await expect(page.getByTestId("saves")).toHaveText("guests=7 name=Grace note=Bye code=GX");
    await expectDefaults(page);
    await expect(saved(page, "guests")).toBeFocused();
    await saved(page, "guests").press("Enter");
    await expect(page.getByTestId("saves")).toHaveText(/, guests=2 name=Ada note=Hello code=GX$/);
  });

  test("a reset button does the same", async ({ page }) => {
    await open(page);
    await fill(page);
    await page.getByRole("button", { name: "Start again" }).click();
    await expectDefaults(page);
  });
});

test.describe("a file input on a narrow screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("has a button to press, inside the field, clear of a long file name", async ({ page }) => {
    await open(page);
    const secondary = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("div"));
      probe.style.background = "var(--secondary)";
      return getComputedStyle(probe).backgroundColor;
    });
    for (const [size, high] of [
      ["sm", 22],
      ["md", 30],
      ["lg", 34],
    ] as const) {
      const input = page.getByTestId(`file-${size}`);
      await input.setInputFiles({
        name: `${"a-long-name-with-no-space-in-it-".repeat(4)}.pdf`,
        mimeType: "application/pdf",
        buffer: Buffer.from("x"),
      });
      const button = await input.evaluate((el) => {
        const { backgroundColor, height, marginInlineEnd, paddingInlineStart, fontFamily } =
          getComputedStyle(el, "::file-selector-button");
        return { backgroundColor, height, marginInlineEnd, paddingInlineStart, fontFamily };
      });
      expect.soft(button, size).toEqual({
        backgroundColor: secondary,
        height: `${high}px`,
        marginInlineEnd: "12px",
        paddingInlineStart: "12px",
        fontFamily: await input.evaluate((el) => getComputedStyle(el).fontFamily),
      });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test.describe("the button of a file input", () => {
  const button = (page: Page, testId: string) =>
    page.getByTestId(testId).evaluate((el) => {
      const { backgroundColor, cursor, height, lineHeight, fontSize } = getComputedStyle(
        el,
        "::file-selector-button",
      );
      return { backgroundColor, cursor, height, lineHeight, fontSize };
    });

  test("answers the mouse, but not when it is disabled", async ({ page }) => {
    await open(page);
    for (const [testId, cursor, answers] of [
      ["file-md", "pointer", true],
      ["file-disabled", "not-allowed", false],
    ] as const) {
      const rest = await button(page, testId);
      expect.soft(rest.cursor, testId).toBe(cursor);
      // Over the button, at the start of the field.
      await page.getByTestId(testId).hover({ position: { x: 30, y: 20 }, force: true });
      const hovered = await button(page, testId);
      expect.soft(hovered.backgroundColor !== rest.backgroundColor, testId).toBe(answers);
    }
  });

  test("sits as far from the field's start as from its top", async ({ page }) => {
    await open(page);
    for (const size of ["sm", "md", "lg"])
      await expect
        .soft(page.getByTestId(`file-${size}`), size)
        .toHaveCSS("padding-inline-start", "4px");
    await expect.soft(page.getByTestId("input-md")).toHaveCSS("padding-inline-start", "12px");
  });

  test("holds its line of text, whatever the padding", async ({ page }) => {
    await open(page, { host: ".host-padding { padding-block: 12px }" });
    expect((await button(page, "file-padded")).height).toBe("20px");
    const { lineHeight, fontSize } = await button(page, "file-sm");
    expect(lineHeight).toBe(fontSize);
  });
});

test.describe("on a phone turned sideways", () => {
  // Wide enough for the `sm:` text size.
  test.use({ viewport: { width: 750, height: 340 }, hasTouch: true, isMobile: true });

  test("every field keeps 16px text, so iOS doesn't zoom in on focus", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const texts = await page
      .locator("input:not([aria-hidden]), textarea")
      .evaluateAll((all) =>
        all.map((el) => [
          el.closest("[data-testid]")?.getAttribute("data-testid"),
          getComputedStyle(el).fontSize,
        ]),
      );
    expect(texts.length).toBeGreaterThan(8);
    for (const [name, size] of texts) expect.soft(size, `${name}`).toBe("16px");
  });
});
