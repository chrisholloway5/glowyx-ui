import { type Selector, type SelectorComponent, transform } from "lightningcss";
import { looksAround, nested, print, unwrap, utilities } from "./scope-css.ts";

/**
 * The shapes of a selector for which Chrome styles much of a page again as something small changes in it: a
 * letter in a field, a row that is added, a dialog that opens. One rule of such a shape in the stylesheet
 * is enough, and nothing on the page has to fit it. Each with what to write instead.
 */
export const shapes = {
  // The browser doesn't see that there has to be an `.x` around. So it tries the rule on every element of
  // the page, and follows what changes around each.
  brackets:
    "an ancestor in the brackets of :where() or :is(): write [:where(&)>*], not [:where(&>*)]",
  // Whatever any rule counts, one of the page's own too, is then styled again as a :has() is.
  counted: ":has() in the brackets of :nth-child(… of …): let the elements themselves say it",
  // What is dragged, or drawn by script, changes an inline style in every frame.
  style: "[style] before a combinator: ask for a class or a data attribute",
  // As a popup is put behind the page, the page is no longer the :last-child.
  place:
    "a place, such as :last-child, before a combinator: name what is styled, by more than its data-slot or data-size",
  // A browser goes by the names of what is added, and all that is ours has a data-slot.
  sibling:
    "~ or + behind no name, or behind only a data-slot or data-size: ask for :not(:first-child), or name what is styled",
  // Tailwind's `:where(.x > :not(:last-child))`. When a menu or a dialog is put behind the page, all that is
  // in the page is styled again: 522 elements in place of 22 on the page of restyle.spec.ts.
  between:
    "divide-* or space-*: use a gap, or write [&>:where(:not(:last-child))]:border-e and the like",
} as const;

export type Shape = keyof typeof shapes;

/** What stands between two combinators. */
interface Compound {
  parts: Selector;
  /** The combinator behind it. */
  before?: string;
}

function compounds(selector: Selector): Compound[] {
  let last: Compound = { parts: [] };
  const all = [last];
  for (const part of selector) {
    if (part.type !== "combinator" || part.value === "pseudo-element") last.parts.push(part);
    else {
      last.before = part.value;
      last = { parts: [] };
      all.push(last);
    }
  }
  return all;
}

const lastOf = (selector: Selector): Selector => compounds(selector).at(-1)?.parts ?? [];

/** The names by which a browser can find the elements of a compound. None for `*` and `:not(…)`. */
function namesOf(parts: Selector): string[] {
  return parts.flatMap((part) => {
    if (part.type === "class" || part.type === "id") return [`.${part.name}`];
    if (part.type === "attribute") return [`[${part.name}`];
    if (part.type === "type") return [part.name];
    if (part.type !== "pseudo-class" || (part.kind !== "is" && part.kind !== "where")) return [];
    const each = part.selectors.map((selector) => namesOf(lastOf(selector)));
    return each.every(({ length }) => length > 0) ? each.flat() : [];
  });
}

const isList = (part: SelectorComponent) => nested(part).length > 1;

/** What all of our elements have, and what many have: a table may hold a Button in every row. */
const common = ["data-slot", "data-size"];

/** The tags that a page has hundreds of. */
const everywhere = ["div", "span"];

/**
 * Whether it finds only a few. It goes by a class, else by the first attribute, else by a tag. By a list,
 * such as `:where(.a,.b)`, it goes only where nothing beside it has a name.
 */
function isTold(parts: Selector): boolean {
  const single = namesOf(parts.filter((part) => !isList(part)));
  const names = (single.length > 0 ? single : namesOf(parts)).filter((name) => name !== ".glowyx");
  const name = [".", "[", ""].flatMap((sign) => names.filter((each) => each.startsWith(sign)))[0];
  return (
    name !== undefined &&
    !common.some((each) => name === `[${each}`) &&
    !names.some((each) => everywhere.includes(each) && !/^[.[]/.test(name))
  );
}

/** Whether something that is added can stand before a `~` or `+` by this, whatever it is. */
function isAnything(parts: Selector): boolean {
  const names = (part: SelectorComponent): string[] => {
    if (part.type === "class" || part.type === "id" || part.type === "attribute")
      return [part.name];
    if (part.type === "pseudo-class" && part.kind === "has") return [];
    return nested(part).flatMap((selector) => selector.flatMap(names));
  };
  const isPlain = ({ type }: SelectorComponent) => type !== "pseudo-class" && type !== "type";
  if (!parts.some((part) => isPlain(part) && names(part).length > 0)) return true;
  return parts.flatMap(names).some((name) => common.includes(name) || name === "glowyx");
}

const byPlace = /^((first|last|only|nth|nth-last)-(child|of-type)|nth(-last)?-col)$/;

const asksForPlace = (part: SelectorComponent): boolean =>
  (part.type === "pseudo-class" && byPlace.test(part.kind)) ||
  nested(part).some((selector) => selector.some(asksForPlace));

/** Whether it is what Tailwind writes for `divide-*` and `space-*`: an ancestor and a place in one `:where()`. */
const isBetween = (selector: Selector) =>
  unwrap(selector) !== selector &&
  selector
    .slice(0, 1)
    .flatMap(nested)
    .some((inner) => lastOf(inner).some(asksForPlace));

/** The shapes in a selector. `styled` is what a rule styles behind it, if it stands in brackets. */
function shapesIn(selector: Selector, styled?: Selector): Shape[] {
  return compounds(selector).flatMap(({ parts, before }) => {
    const goal = before ? (styled ?? lastOf(selector)) : styled;
    const isMuch = goal !== undefined && !isTold(goal);
    const found = parts.flatMap((part): Shape[] => {
      if (part.type === "attribute") return goal && part.name === "style" ? ["style"] : [];
      // What a :has() asks is another matter: restyle.test.ts looks at that in the source.
      if (part.type !== "pseudo-class" || part.kind === "has") return [];
      const counts = "of" in part && part.of?.some((each) => each.some(looksAround));
      return [
        ...(counts ? (["counted"] as const) : []),
        ...(isMuch && byPlace.test(part.kind) ? (["place"] as const) : []),
        ...nested(part).flatMap((each) => shapesIn(each, goal)),
      ];
    });
    const isSibling = before?.endsWith("-sibling") && isMuch && isAnything(parts);
    return isSibling ? [...found, "sibling"] : found;
  });
}

export interface SlowSelector {
  selector: string;
  /** The class that a source has for it. */
  utility?: string;
  shape: Shape;
}

/** The selectors of a stylesheet with one of the shapes. */
export function slowSelectors(css: string): SlowSelector[] {
  const found: SlowSelector[] = [];
  transform({
    filename: "styles.css",
    code: Buffer.from(css),
    visitor: {
      Rule: {
        style({ value: { selectors } }) {
          for (const selector of selectors) {
            const [utility] = utilities(selector);
            const all = new Set(shapesIn(selector));
            // Tailwind's own `*:` and `group-*` have such brackets too, and cost nothing that can be measured.
            const isOurs = /\[:(is|where)\(&/.test(utility ?? "");
            if (isOurs && unwrap(selector) !== selector) all.add("brackets");
            if (isBetween(selector)) all.add("between");
            for (const shape of all) found.push({ selector: print(selector), utility, shape });
          }
        },
      },
    },
  });
  return found;
}
