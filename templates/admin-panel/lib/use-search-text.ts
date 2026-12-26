"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { addressOf } from "@/content/site";

type Change = string | ((last: string) => string);

/**
 * The query of the address, "state=new&page=2", and a way to change it. Back undoes a change that was
 * pushed. A page that uses it needs a <Suspense> around it, since nobody knows the query while it is built.
 */
export function useSearchText(): [string, (next: Change, options?: { push?: boolean }) => void] {
  const text = useSearchParams().toString();
  const path = addressOf(usePathname());
  const change = useCallback(
    (next: Change, { push = false } = {}) => {
      // The address itself, and not `text`: of two changes at once the second has to know the first.
      const search = typeof next === "string" ? next : next(window.location.search.slice(1));
      const url = search ? `${path}?${search}` : path;
      // Next.js follows both, without asking a server for the page.
      if (push) window.history.pushState(null, "", url);
      else window.history.replaceState(null, "", url);
    },
    [path],
  );
  return [text, change];
}
