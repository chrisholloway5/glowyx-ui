import type { ElementContext } from "axe-core";
import { few } from "./describe.ts";
import { clear } from "./sight.ts";

const coloured = (el: Element) => {
  const { backgroundColor, backgroundImage } = getComputedStyle(el);
  return !clear(backgroundColor) || backgroundImage !== "none" || el.matches("img, video, canvas");
};

/**
 * Whether what lies behind a text is in a box that scrolls beneath it, as a page does under its bar. Axe
 * looks for it only among the elements of the text's own scrolling box, so it takes the colour of the box
 * that scrolls for what the page shows there. Of a picture it says itself that it can't tell.
 */
function overScrolled(text: Element): boolean {
  const { left, top, width, height } = text.getBoundingClientRect();
  const under = document
    .elementsFromPoint(left + width / 2, top + height / 2)
    .find((el) => el !== text && !text.contains(el) && coloured(el));
  for (let el = under?.parentElement; el && !el.contains(text); el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth) {
      const { overflowX, overflowY } = getComputedStyle(el);
      if (/auto|scroll|hidden/.test(overflowX + overflowY)) return true;
    }
  }
  return false;
}

/** What axe finds against WCAG 2.2 AA, `target-size` included, which it leaves off by itself. */
export async function axeProblems(context: ElementContext = document): Promise<string[]> {
  const { default: axe } = await import("axe-core");
  const { violations } = await axe.run(context, {
    runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    rules: { "target-size": { enabled: true } },
    resultTypes: ["violations"],
    elementRef: true,
  });
  return violations.flatMap(({ id, nodes }) =>
    few(
      nodes
        .filter(({ element }) => id !== "color-contrast" || !element || !overScrolled(element))
        .map(({ target, failureSummary }) => {
          const why = (failureSummary ?? "")
            .split("\n")
            .slice(1)
            .map((line) => line.trim());
          return `${id}: ${target.join(" ")}: ${why.join("; ")}`;
        }),
      6,
    ),
  );
}
