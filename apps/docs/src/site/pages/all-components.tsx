import { allOf, hasWords, inDigits, type ListedCategory } from "../../content/category-words.ts";
import type { DrawnItem } from "../../content/item.ts";
import { categories, isDrawn } from "../../content/kinds.ts";
import { isNew } from "../../content/on-npm.ts";
import { items } from "../../lists/items.ts";
import { PictureNote } from "../picture-note";
import { PieceCard } from "../piece-card";
import { PieceFinder } from "../piece-finder";
import { PieceIndex } from "../piece-index";
import { PageHeader, TextLink } from "../prose";

/** Two rows of four. */
const FIRST = 8;

interface Group {
  id: ListedCategory;
  title: string;
  pieces: DrawnItem[];
}

const drawn = items.filter(isDrawn);
const groups = Object.entries(categories).flatMap(([id, title]): Group[] => {
  const pieces = drawn.filter(({ category }) => category === id);
  return hasWords(id) && pieces.length > 0 ? [{ id, title, pieces }] : [];
});

/** The first pieces of each category as pictures, for whoever can't name what they look for, and then all by name. */
export function AllComponents() {
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <PageHeader title="All components">
        {inDigits(drawn.length)} components, from a button to a chart. Find one by its looks or its
        job.
        <PictureNote />
      </PageHeader>
      <PieceFinder
        total={drawn.length}
        fresh={drawn.filter(({ id }) => isNew(id)).length}
        sections={groups.map(({ id, title, pieces }) => ({
          id,
          title,
          kind: pieces[0]?.kind ?? "component",
          count: pieces.length,
        }))}
      >
        {groups.map(({ id, title, pieces }) => (
          <section key={id} aria-labelledby={id} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2
                id={id}
                className="min-w-0 max-w-full font-bold font-stretch-expanded text-2xl tracking-tight"
              >
                {title}
              </h2>
              <TextLink href={`/docs/categories/${id}/`} className="font-medium text-sm">
                {allOf(id, pieces.length)}
              </TextLink>
            </div>
            <ul className="piece-grid">
              {pieces.slice(0, FIRST).map((item) => (
                <PieceCard key={item.id} item={item} />
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="by-name" className="flex flex-col gap-4">
          <h2
            id="by-name"
            className="min-w-0 max-w-full font-bold font-stretch-expanded text-2xl tracking-tight"
          >
            All {inDigits(drawn.length)} by name
          </h2>
          <PieceIndex />
        </section>
      </PieceFinder>
    </div>
  );
}
