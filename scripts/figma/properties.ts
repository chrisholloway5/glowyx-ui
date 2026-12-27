/** What the properties are called that hold the words of a component. */
import type { KitNode, KitSet } from "../../apps/figma/src/kit.ts";

/** "chips" and "chip" are one word. */
const single = (word: string) => word.replace(/s$/, "");

/** "close 2" for the second layer "dialog-close" of a dialog, and "text" for the layer "badge" of a badge. */
function shortFor(layer: string, component: string): string {
  const [, slot = layer, number = ""] = /^(.*?)( \d+)?$/.exec(layer) ?? [];
  const [words, own] = [slot.split("-"), component.split("-")];
  const isOwn = own.every((word, at) => single(words[at] ?? "") === single(word));
  return `${(isOwn ? words.slice(own.length) : words).join(" ") || "text"}${number}`;
}

/** The names of the properties by those of their layers. One that two layers would share stays long. */
export function propertyNames(
  layers: readonly string[],
  component: string,
  taken: readonly string[] = [],
): Map<string, string> {
  const long = layers.map((layer) => layer.replaceAll("-", " "));
  const short = layers.map((layer) => shortFor(layer, component));
  const isFree = (name: string, at: number) =>
    !taken.includes(name) &&
    ![...short, ...long].some((other, index) => {
      return other === name && index % layers.length !== at;
    });
  return new Map(
    layers.map((layer, at) => {
      const name = [short[at], long[at]].find((one) => one !== undefined && isFree(one, at));
      return [layer, name ?? layer];
    }),
  );
}

/** The set with names that a designer reads, and with no property for what is only a dot or a slash. */
export function withNames<S extends Pick<KitSet, "texts" | "variants">>(
  set: S,
  component: string,
): S {
  const worded = Object.entries(set.texts).filter(([, words]) => /[\p{L}\p{N}]/u.test(words));
  const names = propertyNames(
    worded.map(([layer]) => layer),
    component,
    Object.keys(set.variants[0]?.values ?? {}),
  );
  const renamed = (node: KitNode): KitNode => {
    if (node.kind === "frame") return { ...node, children: node.children.map(renamed) };
    if (node.kind !== "text" || node.property === undefined) return node;
    const { property, ...text } = node;
    const name = names.get(property);
    return name === undefined ? text : { ...text, property: name };
  };
  return {
    ...set,
    texts: Object.fromEntries(worded.map(([layer, words]) => [names.get(layer) ?? layer, words])),
    variants: set.variants.map((variant) => ({ ...variant, node: renamed(variant.node) })),
  };
}
