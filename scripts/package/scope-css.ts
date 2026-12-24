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

function print(selector: Selector): string {
  const css = transform({
    filename: "selector.css",
    code: Buffer.from("a{top:0}"),
    minify: true,
    visitor: { Selector: () => selector },
  }).code.toString();
  return css.slice(0, css.indexOf("{"));
}

/** The selectors in the brackets of `:where()`, `:is()`, `:not()` or `:has()`. */
function nested(part: SelectorComponent): Selector[] {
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
function utilities(selector: Selector): string[] {
  const names = classes(selector);
  return names.filter((name) => !names.some((other) => other.includes(`.${name}`)));
}

/** The selector with `ours` behind the class `name`. */
function scope(selector: Selector, name: string): Selector {
  return selector.flatMap((part) => {
    if (part.type === "class" && part.name === name) return [part, ours];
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
      Selector(selector) {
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
        if (!modes.test(text) && !/\[data-slot[\]=]|\.glowyx\b/.test(text)) found.add(text);
      },
    },
  });
  return [...found];
}
