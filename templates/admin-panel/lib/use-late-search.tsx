"use client";

import { useIsomorphicLayoutEffect } from "glowyx-ui";
import { type ReactNode, Suspense, useCallback, useState } from "react";
import { type SetSearch, useSearchText, useSetSearch } from "./use-search-text";

/**
 * As `useSearchText`, for a page with a field to search in. Such a page can't wait in a <Suspense>: the one
 * that comes in place of the first would lose what somebody has typed there before the page woke up. So the
 * query is `null` until then, and what finds it out, the third, stands anywhere in the page.
 */
export function useLateSearch(): [string | null, SetSearch, ReactNode] {
  const [search, setSearch] = useState<string | null>(null);
  const change = useSetSearch();
  const set = useCallback<SetSearch>(
    (next, options) => {
      const text = change(next, options);
      // At once: Next.js says it a little later, and a letter would be gone for so long.
      setSearch(text);
      return text;
    },
    [change],
  );
  const reader = (
    <Suspense>
      <Reader onSearch={setSearch} />
    </Suspense>
  );
  return [search, set, reader];
}

/** Draws nothing, and says what the address has become. */
function Reader({ onSearch }: { onSearch: (search: string) => void }) {
  const [text] = useSearchText();
  // `text` only tells when to look: it may be the one before the last letter, and the address itself never is.
  useIsomorphicLayoutEffect(() => onSearch(window.location.search.slice(1)), [text, onSearch]);
  return null;
}
