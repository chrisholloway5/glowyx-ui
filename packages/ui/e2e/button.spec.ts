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
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight),
  ).toBeLessThanOrEqual(0);
});
