import { categories, hasPage } from "../content/kinds.ts";
import { pieces } from "../generated/words";
import { items } from "../lists/items.ts";
import { WordGroup } from "./word-group";

const withWords = new Set(pieces.map(({ id }) => id));

/** The categories of the pieces with words and a page, in the sidebar's order, with how many each has. */
export const wordGroups = Object.entries(categories).flatMap(([id, title]) => {
  const inside = items.filter(
    (item) => hasPage(item) && item.category === id && withWords.has(item.id),
  );
  return inside.length > 0 ? [{ id, title, count: inside.length }] : [];
});

/** Every piece that writes words of its own, with the props that take yours. Each group is fetched as it opens. */
export function WordList() {
  return (
    <div className="flex max-w-[40rem] flex-col">
      {wordGroups.map((group) => (
        <WordGroup key={group.id} {...group} />
      ))}
    </div>
  );
}
