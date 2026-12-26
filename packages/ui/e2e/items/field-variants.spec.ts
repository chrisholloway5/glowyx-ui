import { expect, type Locator, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/field-variants.fixture");
const looks = ["outline", "soft", "plain"];

/** What has the border: the input, or the frame around it. */
function boxOf(page: Page, name: string): Locator {
  const input = page.getByRole("textbox", { name, exact: true });
  return name.includes("frame")
    ? page.locator("[data-slot=number-field]").filter({ has: input })
    : input;
}

for (const look of looks) {
  for (const kind of ["box", "frame"]) {
    test(`focus, an error and disabled show: ${look} ${kind}`, async ({ page }) => {
      await open(page);
      const ring = await computedColor(page, "var(--ring)");
      const red = await computedColor(page, "var(--destructive)");
      const box = boxOf(page, `${look} ${kind}`);
      const { height } = (await box.boundingBox()) ?? {};
      await page.getByRole("textbox", { name: `${look} ${kind}`, exact: true }).focus();
      for (const side of ["top", "bottom"])
        await expect(box).toHaveCSS(`border-${side}-color`, ring);
      // The mouse over it doesn't take the focus's colour away.
      await box.hover();
      await page.waitForTimeout(250);
      await expect(box).toHaveCSS("border-top-color", ring);
      expect((await box.boundingBox())?.height).toBe(height);

      const wrong = boxOf(page, `${look} ${kind} wrong`);
      await wrong.hover();
      await page.waitForTimeout(250);
      for (const side of ["top", "bottom"])
        await expect(wrong).toHaveCSS(`border-${side}-color`, red);
      await expect(boxOf(page, `${look} ${kind} off`)).toHaveCSS("opacity", "0.5");
    });
  }
}

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  for (const look of looks) {
    test(`every state has its border: ${look}`, async ({ page, browserName }) => {
      needs("forced colours", browserName);
      await open(page);
      const text = await computedColor(page, "CanvasText");
      // Firefox gives the edge of a field the system's colour for that.
      const edges = [text, await computedColor(page, "ButtonBorder")];
      const gray = await computedColor(page, "GrayText");
      for (const kind of ["box", "frame"]) {
        await expect(boxOf(page, `${look} ${kind}`)).toHaveCSS("border-top-style", "solid");
        const edge = boxOf(page, `${look} ${kind}`).evaluate(
          (box) => getComputedStyle(box).borderTopColor,
        );
        expect(edges).toContain(await edge);
        await expect(boxOf(page, `${look} ${kind} wrong`)).toHaveCSS("border-top-style", "dashed");
        await expect(boxOf(page, `${look} ${kind} off`)).toHaveCSS("border-top-color", gray);
      }
    });
  }
});
