import { type Selector, type SelectorComponent, transform } from "lightningcss";

/** Every element a component styles has a data-slot, or the class glowyx: e2e/scope.spec.ts checks it. */
const ours: SelectorComponent = {
  type: "pseudo-class",
  kind: "where",
  selectors: [[{ type: "attribute", name: "data-slot" }], [{ type: "class", name: "glowyx" }]],
};

/** `:host `, with the space: what follows is an element in a shadow root. */
const inShadowRoot: Selector = [
  { type: "pseudo-class", kind: "host" },
  { type: "combinator", value: "descendant" },
];

/** Classes that a variant, or a mode of the theme, looks for on another element. They are no utilities. */
const marker = /^(dark|light|wireframe|group|peer)(\/|$)/;

export function print(selector: Selector): string {
  const css = transform({
    filename: "selector.css",
    code: Buffer.from("a{top:0}"),
    minify: true,
    visitor: { Selector: () => selector },
  }).code.toString();
  return css.slice(0, css.indexOf("{"));
}

/** The selectors in the brackets of `:where()`, `:is()`, `:not()` or `:has()`. */
export function nested(part: SelectorComponent): Selector[] {
  if (part.type !== "pseudo-class" || part.kind === "host") return [];
  return "selectors" in part && part.selectors ? part.selectors : [];
}

/** The names of the classes in the selector, however deep, without the markers. */
function classes(selector: Selector): string[] {
  return selector.flatMap((part) => {
    if (part.type === "class") return marker.test(part.name) ? [] : [part.name];
    return nested(part).flatMap(classes);
  });
}

/**
 * The names of the utilities in the selector. A class that another one names, as
 * `[&.flex-col]:shrink-0` does, is only what that utility looks for.
 */
export function utilities(selector: Selector): string[] {
  const names = [...new Set(classes(selector))];
  return names.filter((name) => !names.some((other) => other.includes(`.${name}`)));
}

/** Whether it looks at what is in or behind an element, with `:has()`. */
export function looksAround(part: SelectorComponent): boolean {
  if (part.type === "pseudo-class" && part.kind === "has") return true;
  return nested(part).some((selector) => selector.some(looksAround));
}

/**
 * What `*:`, `**:` and `divide-y` reach is one `:is(.x > *)` or `:where(.x > *)` in what Tailwind writes. A
 * browser then can't see that there has to be an `.x` around, so it tries the rule on every element of
 * a page and follows the changes around each. `.x > *` picks the same elements with the same weight.
 */
export function unwrap(selector: Selector): Selector {
  const [part, ...rest] = selector;
  if (part?.type !== "pseudo-class" || (part.kind !== "is" && part.kind !== "where")) {
    return selector;
  }
  const [inner = [], ...others] = part.selectors;
  const at = inner.map(({ type }) => type).lastIndexOf("combinator");
  const combinator = inner[at];
  if (!combinator || others.length > 0) return selector;
  // Beside a `:has()` it stands in brackets on purpose: a browser asks for the `.x` first, and only
  // where there is one for the dearer rest.
  const end = rest.findIndex(({ type }) => type === "combinator");
  if (rest.slice(0, end < 0 ? undefined : end).some(looksAround)) return selector;
  const half = (parts: Selector) =>
    part.kind === "is" ? parts : [{ ...part, selectors: [parts] } as SelectorComponent];
  return [...unwrap(half(inner.slice(0, at))), combinator, ...half(inner.slice(at + 1)), ...rest];
}

/** A class that names a variable of ours, as `[--glowyx-sticky-top:…]` does, before a `~` or `+`. */
function saysItself(selector: Selector, i: number): boolean {
  const [part, next] = selector.slice(i);
  if (part?.type !== "class" || !part.name.includes("--glowyx-")) return false;
  return next?.type === "combinator" && /-sibling$/.test(next.value);
}

/**
 * The selector with `ours` behind the class `name`. Not where the class is on nothing but ours anyway and
 * a `~` follows: whenever an element is added that has a name from before a `~`, and `data-slot` is one
 * that all have, a browser styles again what may stand behind it.
 */
function scope(selector: Selector, name: string): Selector {
  return selector.flatMap((part, i) => {
    if (part.type === "class" && part.name === name) {
      return saysItself(selector, i) ? [part] : [part, ours];
    }
    const inner = nested(part);
    if (inner.length === 0) return [part];
    return [{ ...part, selectors: inner.map((each) => scope(each, name)) } as SelectorComponent];
  });
}

const isTextSize = ({ name }: { name: string }) => name.startsWith("--text-");

/**
 * Limits each utility in the prebuilt stylesheet to the elements our components draw, so that its
 * `.flex` or `.p-4` never touches an element of the page that loads it. The condition is a
 * `:where()`, which leaves the specificity as it was, and it stands right behind the class: what a
 * variant such as `[&>svg]:` draws inside such an element needs no mark of its own.
 *
 * It does the same for the initial values Tailwind keeps in `--tw-…` variables for browsers without
 * `@property`, and repeats them for a shadow root, where `@property` does nothing in any browser. On
 * the page itself they stay behind Tailwind's `@supports`: they would undo the classes of an app
 * whose Tailwind has no layer called `properties`, as 4.0 hasn't.
 *
 * It leaves out the text sizes that theme-only.css works out again for a part with a factor of its own:
 * here each class does so itself, and a `--text-sm` is the page's.
 */
export function scopeStyles(css: string): string {
  let fallbacks = 0;
  const result = transform({
    filename: "styles.css",
    code: Buffer.from(css),
    minify: true,
    visitor: {
      Rule: {
        style(rule) {
          const { declarations = [], importantDeclarations = [] } = rule.value.declarations ?? {};
          const all = [...declarations, ...importantDeclarations];
          const sizes = all.filter((each) => each.property === "custom" && isTextSize(each.value));
          return sizes.length > 0 && sizes.length === all.length ? [] : undefined;
        },
        "layer-block"(rule) {
          if (rule.value.name?.join(".") !== "properties") return;
          const [support, ...rest] = rule.value.rules;
          if (support?.type !== "supports" || rest.length > 0) return;
          const [initial, ...others] = support.value.rules;
          if (initial?.type !== "style" || others.length > 0) return;
          const selectors = initial.value.selectors.map((selector) => {
            const everything = selector.every(
              (part) => part.type === "universal" || part.type === "pseudo-element",
            );
            return everything
              ? [ours, ...selector.filter((p) => p.type !== "universal")]
              : selector;
          });
          if (selectors.some((selector) => selector[0] !== ours)) return;
          fallbacks += 1;
          const limited = (to: Selector[]) => ({
            ...initial,
            value: { ...initial.value, selectors: to },
          });
          rule.value.rules = [
            { ...support, value: { ...support.value, rules: [limited(selectors)] } },
            limited(selectors.map((selector) => [...inShadowRoot, ...selector])),
          ];
          return rule;
        },
      },
      Selector(wrapped) {
        const selector = unwrap(wrapped);
        const [name, ...others] = utilities(selector).filter((each) => each !== "glowyx");
        if (!name) return;
        if (others.length > 0) {
          throw new Error(`scope-css can't tell which class is ours in ${print(selector)}`);
        }
        return scope(selector, name);
      },
    },
  });
  if (fallbacks !== 1) {
    throw new Error("scope-css no longer finds Tailwind's @property fallback: see scope-css.ts");
  }
  return result.code.toString();
}

/**
 * The page's root, a shadow root's host, and what carries the class of a mode: also one inside another, and
 * whatever has colours of its own inside the wireframe mode. A `light` outside a dark part is the page's.
 */
const modes =
  /^(:root|(:host(\((\.dark|\.wireframe)+\))?|(\.dark|\.wireframe)+)( (\.dark|\.light|\.wireframe)+|(?<=\.wireframe\)?) :where\([^()]*\))?)$/;

/** The selectors that could match an element that isn't ours. The tokens belong on those with a mode. */
export function unscopedSelectors(css: string): string[] {
  const found = new Set<string>();
  transform({
    filename: "styles.css",
    code: Buffer.from(css),
    visitor: {
      Selector(selector) {
        const text = print(selector);
        const isOurs =
          /\[data-slot[\]=]|\.glowyx\b/.test(text) ||
          selector.some((_, i) => saysItself(selector, i));
        if (!isOurs && !modes.test(text)) found.add(text);
      },
    },
  });
  return [...found];
}
