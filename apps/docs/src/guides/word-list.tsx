import { createElement } from "react";
import { categories, itemHref } from "../content/kinds.ts";
import type { PieceWords } from "../content/words.ts";
import { pieces } from "../generated/words";
import { items } from "../lists/items.ts";
import { withBasePath } from "../site/base-path";
import { Fold } from "../site/fold";

/** The props that hold its words, each once: several parts of a piece may have the same. */
export const propsOf = ({ words }: PieceWords): string[] => [
  ...new Set(Object.values(words).flatMap((each) => Object.keys(each))),
];

const byId = new Map(items.map((item) => [item.id, item]));

/** The pieces with words and a page, by the category that the sidebar has them under. */
export const wordGroups = Object.entries(categories).flatMap(([id, title]) => {
  const inside = pieces.flatMap((piece) => {
    const item = byId.get(piece.id);
    if (!item || item.kind === "lib" || item.category !== id) return [];
    return [{ href: itemHref(item), title: piece.title, props: propsOf(piece) }];
  });
  return inside.length > 0 ? [{ id, title, pieces: inside }] : [];
});

/** Every piece that writes words of its own, with the props that take yours. */
export function WordList() {
  return (
    <div className="flex max-w-[40rem] flex-col">
      {wordGroups.map(({ id, title, pieces: inside }) => (
        <Fold
          key={id}
          id={`words-in-${id}`}
          title={title}
          note={inside.length === 1 ? "1 piece" : `${inside.length} pieces`}
        >
          {/* Fixed children take no keys: with hundreds of lines, that is a tenth of the page. */}
          {createElement(
            "ul",
            { className: "word-list" },
            ...inside.map((piece) => (
              // biome-ignore lint/correctness/useJsxKeyInIterable: createElement takes them one by one.
              <li>
                <a href={withBasePath(piece.href)}>{piece.title}</a>
                <code dir="ltr">{piece.props.join(", ")}</code>
              </li>
            )),
          )}
        </Fold>
      ))}
    </div>
  );
}
