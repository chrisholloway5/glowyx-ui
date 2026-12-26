import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/venn-diagram.fixture");

const boxes = (page: Page, label: string, name: string) =>
  page
    .getByRole("figure", { name: label })
    .locator(`[data-slot="venn-diagram-${name}"]`)
    .evaluateAll((all) =>
      all.map((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        return { left, right, top, bottom, text: el.textContent };
      }),
    );
type Box = Awaited<ReturnType<typeof boxes>>[number];
const middleOf = ({ left, right, top, bottom }: Box) => ({
  x: (left + right) / 2,
  y: (top + bottom) / 2,
});

for (const width of [900, 340]) {
  test(`numbers lie in their parts, and a pointer finds them, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 });
    await open(page);
    const circles = await boxes(page, "To work", "circle");
    const texts = await boxes(page, "To work", "text");
    expect(texts).toHaveLength(7);
    const slider = page.getByRole("figure", { name: "To work" }).getByRole("slider");
    const all = texts.find(({ text }) => text === "40");
    if (!all) throw new Error("All three have 40 in common.");
    for (const circle of circles) {
      const { x, y } = middleOf(circle);
      const { x: ownX, y: ownY } = middleOf(all);
      expect(Math.hypot(x - ownX, y - ownY)).toBeLessThan((circle.right - circle.left) / 2);
    }
    const { x, y } = middleOf(all);
    await page.mouse.move(x, y);
    await expect(slider).toHaveAttribute("aria-valuetext", /^All three: 40,/);
  });

  test(`names and numbers never lie on each other at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 });
    await open(page);
    for (const label of ["To work", "Thin", "Wide letters"]) {
      const all = [...(await boxes(page, label, "name")), ...(await boxes(page, label, "text"))];
      for (const [i, a] of all.entries()) {
        for (const b of all.slice(i + 1)) {
          const apart =
            a.right <= b.left + 1 ||
            b.right <= a.left + 1 ||
            a.bottom <= b.top + 1 ||
            b.bottom <= a.top + 1;
          expect(apart, `${a.text} and ${b.text}`).toBe(true);
        }
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });

  test(`a short name of wide letters is whole at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 });
    await open(page);
    const names = await page
      .getByRole("figure", { name: "Wide letters" })
      .locator('[data-slot="venn-diagram-name"]')
      .evaluateAll((all) => all.map((el) => [el.textContent, el.scrollWidth - el.clientWidth]));
    expect(names).toEqual([
      ["Mammals", 0],
      ["WWW", 0],
      ["Gamma", 0],
    ]);
  });
}
