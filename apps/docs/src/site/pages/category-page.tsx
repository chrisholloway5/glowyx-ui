import {
  categoryHeading,
  categoryWords,
  type ListedCategory,
} from "../../content/category-words.ts";
import type { PageItem } from "../../content/item.ts";
import { categories, hasPage, isDrawn, itemHref } from "../../content/kinds.ts";
import { items } from "../../lists/items.ts";
import { ListFilter } from "../list-filter";
import { PictureNote } from "../picture-note";
import { PieceCard } from "../piece-card";
import { PieceTile } from "../piece-tile";
import { PlayOnPoint } from "../play-on-point";
import { PageHeader, TextLink } from "../prose";

/** From this many pieces on, a filter helps more than it is in the way. */
const FILTER_FROM = 12;

const inside = (category: ListedCategory): PageItem[] =>
  items.filter(
    (item): item is PageItem =>
      hasPage(item) && (isDrawn(item) || item.kind === "hook") && item.category === category,
  );

/** Every piece of a category with its picture and its one sentence. The hooks have nothing to show. */
export function CategoryPage({ category }: { category: ListedCategory }) {
  const pieces = inside(category);
  const { several, lead } = categoryWords[category];
  const hooks = category === "hooks";
  const list = hooks ? (
    <ul className="piece-list">
      {pieces.map((item) => (
        <PieceTile key={item.id} id={item.id} href={itemHref(item)} title={item.title}>
          <p>{item.description}</p>
        </PieceTile>
      ))}
    </ul>
  ) : (
    <PlayOnPoint>
      <ul className="piece-grid piece-grid-told">
        {pieces.map((item) => (
          <PieceCard key={item.id} item={item}>
            <p>{item.description}</p>
          </PieceCard>
        ))}
      </ul>
    </PlayOnPoint>
  );
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <div className="flex max-w-3xl flex-col gap-3">
        {hooks ? null : (
          <p className="text-muted-foreground text-sm">
            <TextLink href="/docs/components/">Components</TextLink>
          </p>
        )}
        <PageHeader title={categoryHeading(category, pieces.length)}>
          {lead}
          {hooks ? null : <PictureNote />}
        </PageHeader>
      </div>
      {pieces.length >= FILTER_FROM ? (
        <ListFilter
          folder={hooks ? "hooks" : "components"}
          {...(!hooks && { tag: categories[category] })}
          total={pieces.length}
          noun={several}
        >
          {list}
        </ListFilter>
      ) : (
        list
      )}
    </div>
  );
}
