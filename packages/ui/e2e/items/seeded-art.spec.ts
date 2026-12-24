import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/seeded-art.fixture");

const size = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    return [Math.round(width), Math.round(height)];
  });

test("has the shape of its ratio, until a class gives it a size", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await size(page, "wide")).toEqual([160, 90]);
  expect(await size(page, "square")).toEqual([160, 160]);
  expect(await size(page, "tall")).toEqual([160, 213]);
  expect(await size(page, "own")).toEqual([40, 40]);
});

test("keeps initials on their disc", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const pictures = page.getByTestId("initials");
  await expect(pictures).toHaveCount(3);
  for (const picture of await pictures.all()) {
    const [disc, text] = await Promise.all(
      ["circle", "text"].map((part) => picture.locator(part).boundingBox()),
    );
    if (!disc || !text) throw new Error("Not drawn");
    expect(text.x).toBeGreaterThan(disc.x);
    expect(text.x + text.width).toBeLessThan(disc.x + disc.width);
    const middle = (box: { y: number; height: number }) => box.y + box.height / 2;
    expect(Math.abs(middle(text) - middle(disc))).toBeLessThan(disc.height * 0.08);
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  for (const name of ["wide", "maze"]) {
    test(`draws ${name} as thin lines in the text's colour`, async ({ page }) => {
      await open(page);
      const looks = await page.getByTestId(name).evaluate((el) => {
        const probe = document.createElement("i");
        probe.style.color = "CanvasText";
        probe.style.backgroundColor = "Canvas";
        document.body.append(probe);
        const { color, backgroundColor } = getComputedStyle(probe);
        return [...el.querySelectorAll("path")].map((path) => {
          const { fill, stroke, strokeWidth } = getComputedStyle(path);
          const filled = fill === backgroundColor || fill === "none";
          return filled && stroke === color && strokeWidth === "1px";
        });
      });
      expect(looks.length).toBeGreaterThan(2);
      expect(looks).not.toContain(false);
    });
  }
});
