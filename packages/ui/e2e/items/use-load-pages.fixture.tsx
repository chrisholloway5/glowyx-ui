import { LoadMore, useLoadPages } from "glowyx-ui";

export function Books() {
  const { items, status, error, hasMore, loadMore } = useLoadPages(
    "books",
    async ({ cursor, signal }) => {
      const answer = await fetch(`/api/books?after=${cursor ?? 0}`, { signal });
      if (!answer.ok) throw new Error("no");
      return (await answer.json()) as { items: string[]; cursor?: string };
    },
    { getId: (book) => book },
  );
  return (
    <>
      <ul>
        {items.map((book) => (
          <li key={book}>{book}</li>
        ))}
      </ul>
      <LoadMore
        hasMore={hasMore}
        loading={status === "loading"}
        error={error}
        onLoadMore={loadMore}
      />
    </>
  );
}
