import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/callout.fixture");

test("without a title, the icon is level with the first line and the padding is even", async ({
  page,
}) => {
  await open(page);
  for (const text of ["16px", "32px"]) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, text);
    for (const size of ["sm", "md", "lg"]) {
      const at = await page.getByTestId(`untitled-${size}`).evaluate((callout) => {
        const box = callout.getBoundingClientRect();
        const icon = callout.querySelector("[data-slot=callout-icon]")?.getBoundingClientRect();
        const [first, last] = Array.from(callout.querySelectorAll("p"), (p) => {
          const range = document.createRange();
          range.selectNodeContents(p);
          return { line: range.getClientRects()[0], box: p.getBoundingClientRect() };
        });
        if (!icon || !first?.line || !last) throw new Error("no icon or no text");
        return {
          icon: icon.top + icon.height / 2,
          line: first.line.top + first.line.height / 2,
          above: first.box.top - box.top,
          below: box.bottom - last.box.bottom,
        };
      });
      expect(Math.abs(at.icon - at.line), `${size} at ${text}`).toBeLessThan(1.5);
      expect(Math.abs(at.above - at.below), `${size} at ${text}`).toBeLessThan(0.5);
    }
  }
});

test.describe("on a narrow screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("a wide code block scrolls in the callout, and a long word breaks", async ({ page }) => {
    await open(page);
    const pre = page.getByTestId("wide").locator("pre");
    expect(await pre.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expect(page.getByTestId("no-actions")).toBeHidden();
  });
});

test("a link has the colour of the text around it, and a line under it", async ({ page }) => {
  await open(page);
  const links = await page.getByTestId("linked").evaluateAll((callouts) =>
    callouts.map((callout) => {
      const link = getComputedStyle(callout.querySelector("a") as Element);
      return [link.color === getComputedStyle(callout).color, link.textDecorationLine];
    }),
  );
  expect(links).toEqual(Array(24).fill([true, "underline"]));
});
