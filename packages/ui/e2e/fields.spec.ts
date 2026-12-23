import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

/** Input, Textarea and Number Field in an app without Tailwind. */
const open = fixture("fields");

const group = (page: Page, testId: string) =>
  page.getByTestId(testId).locator("[data-slot=number-field-group]");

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
        .soft((await group(page, `number-field-${size}`).boundingBox())?.height, size)
        .toBe(high);
    }
    expect.soft(await height("input"), "input, no size").toBe(40);
    expect.soft((await group(page, "number-field").boundingBox())?.height, "no size").toBe(40);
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
      const frame = group(page, testId);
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
    expect((await group(page, "number-field-short").boundingBox())?.height).toBe(32);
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
