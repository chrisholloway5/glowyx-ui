/** The words of the pages with walls: one for each department, and one for all of them. */

export const listWords = {
  /** Above the list, where all walls are one. */
  all: "Everything we sell, on one long wall.",
  found: (query: string) => `For “${query}”`,
  foundText: (count: number) =>
    count === 0
      ? "Nothing on our shelves goes by that name. Try the thing itself, or the work it is for."
      : count === 1
        ? "One thing on our shelves fits."
        : `${count} things on our shelves fit, the best first.`,
  looking: "One moment, we look for it.",
  /** When the search itself didn't load. */
  notFound: "We couldn't look for it just now, so here is everything we sell.",
  /** The link that ends a search. */
  drop: "Show everything again",
  failed: "The rest of this wall didn't load, so you see only a part of it.",
  again: "Try again",
};
