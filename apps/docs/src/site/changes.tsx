import { createElement, type ReactNode } from "react";
import type { Block, Inline } from "../content/changelog.ts";
import { ownAddress } from "../content/changelog-links.ts";
import { CodeBlock, type CodeLang } from "./code-block";
import { TextLink } from "./prose";

/*
 * `createElement` takes the children one by one. The text is fixed, so none of them needs a key, and in
 * the data of a page with six hundred changes no key is written either.
 */
function word(one: Inline): ReactNode {
  if (typeof one === "string") return one;
  if ("code" in one) return <code dir="ltr">{one.code}</code>;
  if ("strong" in one) return createElement("strong", null, ...one.strong.map(word));
  const words = one.words.map(word);
  const href = ownAddress(one.href);
  // An old version may name a page that has gone since. Its words stay.
  return href ? createElement(TextLink, { href }, ...words) : createElement("span", null, ...words);
}

function drawn(block: Block): ReactNode {
  if (block.kind === "code") return <CodeBlock code={block.code} lang={block.lang as CodeLang} />;
  if (block.kind === "text") return createElement("p", null, ...block.words.map(word));
  const items = block.items.map((item) => {
    const [only, ...more] = item;
    const isLine = only?.kind === "text" && more.length === 0;
    return createElement("li", null, ...(isLine ? only.words.map(word) : item.map(drawn)));
  });
  return createElement("ul", null, ...items);
}

/** Text from the changelog. Its look is in app/styles/changelog.css, once for the hundreds of lines a version may have. */
export function Changes({ blocks }: { blocks: readonly Block[] }) {
  return createElement("div", { className: "changes" }, ...blocks.map(drawn));
}
