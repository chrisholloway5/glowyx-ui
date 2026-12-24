import { useCallback, useEffect, useRef } from "react";
import type { ListQuery } from "../list-query";

type Change = Partial<ListQuery>;

/** Marks an entry of the browser's history that begins with an opened icon. */
const KEY = "glowyxIcon";
const isStep = () => Boolean((history.state as Record<string, unknown> | null)?.[KEY]);

/**
 * Opens and closes an icon of a list that `useListQuery` keeps. Opening one is a step in the browser's
 * history, so that Back closes it, as people expect of what covers a phone's screen. Closed in another
 * way, the step is taken back. The style that was chosen meanwhile stays.
 */
export function useOpened(
  query: ListQuery,
  names: readonly string[],
  change: (given: Change) => void,
) {
  const latest = useRef(query);
  latest.current = query;
  /** The style while an icon is open. At Back the list is drawn anew before anything else hears of it. */
  const style = useRef<string>(undefined);
  if (query.values.icon) style.current = query.values.style ?? "";
  /** What else changes when the step has been taken back. Also says that it is under way. */
  const after = useRef<Change>(undefined);

  useEffect(() => {
    const back = () => {
      const given = after.current;
      after.current = undefined;
      if (style.current === undefined || new URLSearchParams(location.search).has("icon")) return;
      // The list has read the address at this same event: it listens first.
      change({ ...given, values: { style: style.current, ...given?.values } });
      style.current = undefined;
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [change]);

  const open = useCallback(
    (icon: string) => {
      const { q, values } = latest.current;
      if (!values.icon) {
        // A letter typed just now isn't in the address yet, and Back leads to this one.
        const address = new URL(location.href);
        for (const [name, value] of [["q", q.trim()], ...names.map((name) => [name, values[name]])])
          if (name && value) address.searchParams.set(name, value);
          else if (name) address.searchParams.delete(name);
        history.replaceState(history.state, "", address);
        history.pushState({ ...history.state, [KEY]: true }, "", address);
      }
      change({ values: { icon } });
    },
    [change, names],
  );

  const close = useCallback(
    (given: Change = {}) => {
      if (after.current) return;
      if (!isStep()) {
        change({ ...given, values: { ...given.values, icon: "" } });
        style.current = undefined;
        return;
      }
      after.current = given;
      history.back();
    },
    [change],
  );

  return { open, close };
}
