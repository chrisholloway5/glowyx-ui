/**
 * An example of a menu needs links, and they lead to pages of an app that isn't there, "/orders", or to
 * a part that isn't there either, "#prices". On
 * the page that shows it, such an address is no mistake (site/made-up-links.tsx holds the click back).
 */
import type { Item } from "../../apps/docs/src/content/item.ts";
import { hasPage, itemHref } from "../../apps/docs/src/content/kinds.ts";

const literal = (text: string) => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");

/** What a component may add after the question mark. It is still the same page. */
const more = (page: string) => (page.includes("\\?") ? "(?:&[^#]*)?" : "(?:\\?[^#]*)?");

/**
 * The addresses in some code, as patterns: `/shop/${page}` is every address under /shop/, and
 * `${pages[sign]}/${id}` every one under an address that the code names elsewhere. `${path}${slug}` has no
 * slash of its own, so there it is every one under an address that ends in one, such as "/goods/".
 * `"/orders/{number}/pay"` in a data file is such an address too: the section puts the number in.
 */
export function addressesIn(code: string): RegExp[] {
  const plain = [...code.matchAll(/"((?:#|\/(?!\/))[^"\n]*)"/g)].map(([, address = ""]) => address);
  const made = [...code.matchAll(/`((?:\$\{[^}`]*\})?(?:#|\/(?!\/))[^`\n]*)`/g)].flatMap(
    ([, address = ""]) => {
      const [first = "", ...rest] = address.split(/\$\{[^}]*\}/);
      if (first) return [[first, ...rest]];
      const [next = "", ...others] = rest;
      return plain.map((start) => [start + next, ...others]);
    },
  );
  const isPut = /`\$\{[^}`]*\}\$\{/.test(code);
  const under = isPut ? plain.filter((address) => /^\/[^?#]+\/$/.test(address)) : [];
  return [
    ...plain.map((address) => address.split(/\{\w+\}/)),
    ...made,
    ...under.map((address) => [address, ""]),
  ].map((parts) => {
    const [page = "", ...part] = parts.map(literal).join(".+").split("#");
    return new RegExp(`^${[page && page + more(page), ...part].join("#")}$`);
  });
}

/** The sections that a stage draws, by its code: a page may stand between its header and its footer there. */
export function sectionsOn(stage: string): string[] {
  const found = [...stage.matchAll(/from "(?:\.\.|@)\/blocks\/([^/"]+)\//g)].map(
    ([, id = ""]) => id,
  );
  return [...new Set(found)];
}

/**
 * Gives a function that says which addresses the examples on a page may hold. A page is named by its
 * file in the export, such as "docs/components/tab-nav/index.html". `sources` gives a piece's files:
 * its examples, or a template's own.
 */
export function madeUpLinks(
  items: readonly Item[],
  sources: (item: Item) => readonly string[],
): (page: string) => readonly RegExp[] {
  const pages = new Map<string, Item>();
  for (const item of items) {
    if (!hasPage(item)) continue;
    pages.set(`${itemHref(item).slice(1)}index.html`, item);
    if (item.kind === "block") pages.set(`blocks/${item.id}/index.html`, item);
  }
  return (page) => {
    const item = pages.get(page);
    // As one, since a section names its addresses in one file and puts them together in another.
    return item ? addressesIn(sources(item).join("\n")) : [];
  };
}
