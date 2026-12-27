"use client";

import { LoadMore, useLoadPages } from "glowyx-ui";

const books = [
  "Bread at Home",
  "Building with Clay",
  "Coastal Birds",
  "Cooking for Two",
  "Fifty Short Walks",
  "Gardens in the Shade",
  "Knots and Ropes",
  "Maps of the North",
  "Mending Clothes",
  "Night Skies",
  "Pickles and Jams",
  "Wood Stoves",
];

export default function UseLoadPagesBasic() {
  const { items, status, error, hasMore, loadMore } = useLoadPages(
    "books",
    // Stands in for your server, which gives four books at a time.
    async ({ cursor }) => {
      await new Promise((resolve) => setTimeout(resolve, 700));
      const start = Number(cursor ?? 0);
      const end = start + 4;
      return {
        items: books.slice(start, end),
        cursor: end < books.length ? String(end) : null,
      };
    },
    { getId: (book) => book },
  );

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul aria-label="Books" className="flex flex-col gap-2 text-sm">
        {items.map((book) => (
          <li key={book}>{book}</li>
        ))}
      </ul>
      <LoadMore
        hasMore={hasMore}
        loading={status === "loading"}
        error={error}
        onLoadMore={loadMore}
        loaded={items.length}
      />
    </div>
  );
}
