import { type Selector, transform } from "lightningcss";
import { describe, expect, it } from "vitest";
import { compileStyles, writersOf } from "./compile-styles.ts";
import { print, utilities } from "./scope-css.ts";

const weighsNothing = (selector: Selector): boolean =>
  selector.every(
    (part) =>
      part.type === "combinator" ||
      part.type === "universal" ||
      (part.type === "pseudo-class" && part.kind === "where"),
  );

/** What the reset at the end of build.css sets for all that has a data-slot. */
const isReset = (name: string) =>
  /^(margin|padding)\b|^border\b(?!-(color|collapse|spacing|image))(?!.*(radius|color)$)/.test(
    name,
  );

/** The rules that weigh nothing and set a margin, a padding or a line: the reset takes that away again. */
function weightless(css: string) {
  const found: { utility: string | undefined; selector: string }[] = [];
  transform({
    filename: "styles.css",
    code: Buffer.from(css),
    visitor: {
      Rule: {
        style({ value: { selectors, declarations } }) {
          const names = (declarations?.declarations ?? []).map((each) =>
            each.property === "unparsed" ? each.value.propertyId.property : each.property,
          );
          if (!names.some(isReset)) return;
          for (const selector of selectors.filter(weighsNothing)) {
            found.push({ utility: utilities(selector)[0], selector: print(selector) });
          }
        },
      },
    },
  });
  return found;
}

describe("weightless", () => {
  it("finds a margin, a padding or a line behind :where(), and nothing that weighs something", () => {
    const css =
      ":where(.a)>*{padding-block:1px}:where(.b)>:not(br){margin:1px}.c{border-bottom-width:1px}" +
      ":where(.d>*){border-color:red;border-radius:1px}@media print{:where(.e){border-top:1px solid}}";
    expect(weightless(css).map(({ utility }) => utility)).toEqual(["a", "e"]);
  });
});

/** Where that is meant, and why. */
const meant = new Set([
  // Are the reset, or stand behind it.
  "styles/build.css",
  // Its lines, which build.css says once more behind the reset.
  "components/ui/table.tsx",
  // For the plain text that somebody writes in them: an app's own rule for a `p` or a `dd` wins.
  "components/ui/callout.tsx",
  "components/ui/result.tsx",
  // No margin, as the reset has it too: only the browser's own of a `figure` goes, and that of a Prose stays.
  "components/ui/code-block.tsx",
  "components/ui/locator-map.tsx",
]);

/** Tailwind's own, which build.css says once more behind the reset. */
const saidTwice = new Set(["divide-x"]);

describe("the stylesheet", () => {
  // styles.css has the reset last, and it weighs nothing either. `[:where(&)>:not(br)]:py-3` fits the
  // same elements as `[:where(&)>*]:py-3` and wins, and a class on the element itself still does too.
  it("has no margin, padding or line that the reset takes away", async () => {
    const writers = writersOf();
    const found = weightless(await compileStyles())
      .filter(({ utility = "" }) => !saidTwice.has(utility))
      .flatMap(({ utility, selector }) =>
        writers(utility)
          .filter((file) => !meant.has(file))
          .map((file) => `${file}: ${utility ?? selector}`),
      );
    expect(found).toEqual([]);
  }, 60_000);
});
