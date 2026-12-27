import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { pages } from "@/content/pages";

/** What an address of the site is to the router, which adds the path that the site stands below. */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Opens a page, or the list of what a search finds, without loading the site anew. */
export function useLook() {
  const { push } = useRouter();
  const go = useCallback((href: string) => push(href.slice(base.length) || "/"), [push]);
  const look = useCallback(
    (words: string) => {
      const q = words.trim();
      go(`${pages.shelves.href}${q && `?${new URLSearchParams({ q })}`}`);
    },
    [go],
  );
  return { go, look };
}
