import { expect, test } from "@playwright/test";
import { classesOf } from "../../../../scripts/theme/effects/sheets.ts";
import { openStyled } from "./styled-page.js";

const everywhere = { tag: "@engines" };
const names = classesOf("effect-lines");
const edges = names.filter((name) => name.startsWith("edge-"));
const rules = names.filter((name) => name.startsWith("rule-"));

const host =
  "p,div{margin:0 0 16px}.box{border-radius:14px;width:201px;padding:12px;background:Canvas}" +
  ".lined{border:1px solid red}.box button{width:100%;height:60px;margin:0;padding:0;border:0}";
/** Each edge on a box with a border of its own and on one without. */
const boxes = edges
  .flatMap((edge) => [`box ${edge}`, `box border lined ${edge}`])
  .map((name) => `<div class="${name}"><button type="button">Press</button></div>`)
  .join("");

test(
  "an edge changes neither the size nor the corners, and lets clicks through",
  everywhere,
  async ({ page }) => {
    await openStyled(page, boxes, { host });
    const wrong = await page.evaluate((edges) => {
      const problems: string[] = [];
      for (const box of document.querySelectorAll<HTMLElement>(".box")) {
        const name = box.className;
        box.scrollIntoView({ block: "center" });
        const { width, height } = box.getBoundingClientRect();
        const button = box.querySelector("button") as Element;
        const inner = button.getBoundingClientRect();
        for (const [x, y] of [
          [inner.left + 1, inner.top + 1],
          [inner.right - 1, inner.bottom - 1],
        ] as const) {
          if (document.elementFromPoint(x, y) !== button) problems.push(`${name}: takes a click`);
        }
        if (getComputedStyle(box, "::after").pointerEvents !== "none")
          problems.push(`${name}: its line takes clicks`);
        if (getComputedStyle(box).borderTopLeftRadius !== "14px") problems.push(`${name}: corner`);
        box.classList.remove(...edges);
        const bare = box.getBoundingClientRect();
        if (bare.width !== width || bare.height !== height) problems.push(`${name}: size`);
      }
      return problems;
    }, edges);
    expect(wrong).toEqual([]);
  },
);

test("a line along the edge follows the box's corner", everywhere, async ({ page }) => {
  await openStyled(page, boxes, { host });
  for (const name of ["edge-gradient", "edge-gradient-soft"]) {
    const radius = await page
      .locator(`.box.${name}`)
      .first()
      .evaluate((el) => getComputedStyle(el, "::after").borderTopLeftRadius);
    expect(radius, name).toBe("14px");
  }
});

// What is drawn as a background is gone there, so each has to have a line that isn't.
test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });
  test("each is a plain line that shows", async ({ page }) => {
    await openStyled(page, boxes + rules.map((name) => `<hr class="${name}">`).join(""), { host });
    const missing = await page.evaluate(() => {
      const shows = (css: CSSStyleDeclaration) =>
        ["Top", "Right", "Bottom", "Left"].some(
          (side) =>
            css.getPropertyValue(`border-${side.toLowerCase()}-style`) !== "none" &&
            Number.parseFloat(css.getPropertyValue(`border-${side.toLowerCase()}-width`)) >= 1,
        );
      /** A rule is a plain fill there, in a colour of the system, which stays. */
      const filled = (el: Element) =>
        el.getBoundingClientRect().height >= 1 &&
        getComputedStyle(el).backgroundColor === getComputedStyle(document.body).color;
      return Array.from(document.querySelectorAll(".box, hr"))
        .filter((el) => (el.matches("hr") ? !filled(el) : !shows(getComputedStyle(el, "::after"))))
        .map((el) => el.className);
    });
    expect(missing).toEqual([]);
  });
});
