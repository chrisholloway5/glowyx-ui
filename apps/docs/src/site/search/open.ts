/** The event on `document` that opens the search. Its `detail` holds the first words. */
export const SEARCH_EVENT = "glowyx-search";

/** Opens the search dialog, with these words in it. */
export function openSearch(query = ""): void {
  document.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: { query } }));
}
