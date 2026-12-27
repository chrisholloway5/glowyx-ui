/** The words of a component that a designer may change in Figma's side panel. */
import type { KitFrame, KitNode, KitText, KitVariant } from "../../apps/figma/src/kit.ts";

/** Finds the words that are the same in every variant that has them, and gives each a property. */
export function shareTexts(variants: readonly KitVariant[]): {
  variants: KitVariant[];
  texts: Record<string, string>;
} {
  const wordsOf = ({ runs }: KitText) => runs.map(({ text }) => text).join("");
  const textsOf = (node: KitNode): KitText[] =>
    node.kind === "text" ? [node] : node.kind === "frame" ? node.children.flatMap(textsOf) : [];
  /** "title", or "item 2" for the second text that is called so. */
  const named = (root: KitFrame) => {
    const count = new Map<string, number>();
    return textsOf(root).map((text) => {
      const at = (count.get(text.name) ?? 0) + 1;
      count.set(text.name, at);
      return [at === 1 ? text.name : `${text.name} ${at}`, text] as const;
    });
  };
  const all = new Map<string, Set<string>>();
  for (const { node } of variants)
    for (const [name, text] of named(node)) {
      const said = all.get(name) ?? new Set();
      said.add(text.runs.length === 1 ? wordsOf(text) : "\0");
      all.set(name, said);
    }
  const shared = [...all].flatMap(([name, said]) => {
    const [words = ""] = said;
    return said.size === 1 && !words.includes("\0") ? [[name, words] as const] : [];
  });
  // A long list of properties helps nobody: the words of a table are changed on the layers.
  if (shared.length === 0 || shared.length > 8) return { variants: [...variants], texts: {} };
  const texts = Object.fromEntries(shared);
  return {
    texts,
    variants: variants.map((variant) => {
      const own = new Map(named(variant.node).map(([name, text]) => [text, name]));
      const mark = (node: KitNode): KitNode => {
        if (node.kind === "frame") return { ...node, children: node.children.map(mark) };
        const name = node.kind === "text" ? own.get(node) : undefined;
        return node.kind === "text" && name !== undefined && name in texts
          ? { ...node, property: name }
          : node;
      };
      return { ...variant, node: mark(variant.node) as KitFrame };
    }),
  };
}
