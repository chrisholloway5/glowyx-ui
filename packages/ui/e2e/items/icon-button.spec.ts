import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/icon-button.fixture");
const tooltip = "[data-slot=tooltip-content]";

for (const dir of ["ltr", "rtl"] as const) {
  test(`a badge changes no size and stays inside the button, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    for (const [size, side] of Object.entries({ xs: 24, sm: 32, md: 40, lg: 44 })) {
      const found = await page.getByTestId(size).evaluate((box) => ({
        scrolls: box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight,
        buttons: Array.from(box.querySelectorAll("button"), (button) => {
          const outer = button.getBoundingClientRect();
          const badge = button.querySelector("[data-slot=icon-button-badge]");
          const inner = badge?.getBoundingClientRect() ?? outer;
          return {
            size: [outer.width, outer.height],
            inside:
              inner.left >= outer.left &&
              inner.right <= outer.right &&
              inner.top >= outer.top &&
              inner.bottom <= outer.bottom,
            fits: !badge || badge.scrollWidth <= badge.clientWidth,
          };
        }),
      }));
      const button = { size: [side, side], inside: true, fits: true };
      expect(found, size).toEqual({ scrolls: false, buttons: Array(4).fill(button) });
    }
  });
}

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("a dot is filled and stands out on every button", async ({ page }) => {
    await open(page);
    const picture = (await page.screenshot()).toString("base64");
    const differs = await page.getByTestId("dots").evaluate(async (box, picture) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context?.drawImage(image, 0, 0);
      const scale = image.width / innerWidth;
      const at = (x: number, y: number) =>
        String(context?.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data);
      return Array.from(box.querySelectorAll("button"), (button) => {
        const outer = button.getBoundingClientRect();
        const dot = button.querySelector("[data-slot=icon-button-badge]")?.getBoundingClientRect();
        if (!dot) return "no dot";
        const middle = at(dot.x + dot.width / 2, dot.y + dot.height / 2);
        return middle !== at(outer.x + outer.width / 2, outer.y + outer.height / 2);
      });
    }, picture);
    expect(differs).toEqual([true, true, true, true]);
  });
});

test("shows its name on hover and at once to the keyboard, and Escape hides it", async ({
  page,
}) => {
  await open(page);
  const save = page.getByRole("button", { name: "Save" });
  await save.hover();
  await expect(page.locator(tooltip)).toHaveText("Save");
  await page.mouse.move(0, 0);
  await expect(page.locator(tooltip)).toHaveCount(0);
  // Focus that comes from the keyboard, from the button before.
  await page.getByTestId("lg").getByRole("button", { name: "Toggle" }).focus();
  await page.keyboard.press("Tab");
  await expect(save).toBeFocused();
  await expect(page.locator(tooltip)).toHaveText("Save");
  await page.keyboard.press("Escape");
  await expect(page.locator(tooltip)).toHaveCount(0);
  await expect(save).toBeFocused();
});

test("loading keeps focus, name and size, and ignores a second press", async ({ page }) => {
  await open(page);
  const save = page.getByRole("button", { name: "Save" });
  const before = await save.boundingBox();
  await save.focus();
  await page.keyboard.press("Enter");
  await expect(save).toHaveAttribute("aria-busy", "true");
  await page.keyboard.press("Enter");
  await expect(save).toBeFocused();
  await expect(page.locator("output")).toHaveText("1");
  expect(await save.boundingBox()).toEqual(before);
});

test("shows no tooltip over its own open menu", async ({ page }) => {
  await open(page);
  const more = page.getByRole("button", { name: "More" });
  await more.hover();
  await expect(page.locator(tooltip)).toHaveText("More");
  await more.click();
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
  await expect(page.locator(tooltip)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(more).toBeFocused();
});

test("a link follows its address with Enter", async ({ page }) => {
  await open(page);
  const home = page.getByRole("link", { name: "Home" });
  await home.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#home");
});
