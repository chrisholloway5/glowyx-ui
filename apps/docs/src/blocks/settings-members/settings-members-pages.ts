"use client";

import type { DataTableState } from "glowyx-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Member, MemberRole } from "./settings-members-data";
import { owns } from "./settings-members-rules";

/** What somebody wants to see of a long list. */
export interface MembersQuery {
  /** The first page is 1. */
  page: number;
  pageSize: number;
  /** What was typed, to be found in names and addresses. Empty for everybody. */
  search: string;
  /** `null` for the order your server likes. */
  sort: { column: "name" | "role" | "lastActiveAt"; direction: "ascending" | "descending" } | null;
  /** Only people with one of these. An empty list leaves nobody out. */
  role: readonly string[];
  status: readonly Member["status"][];
  twoFactor: readonly ("on" | "off")[];
}

/** For more people than a page of the app should hold: your server sends them page by page. */
export interface MembersPaging {
  /** How many people there are in all. */
  total: number;
  /** How many active people have the highest role. Which one is the last can't be told from one page. */
  owners: number;
  load: (
    query: MembersQuery,
    options: {
      /** Aborted once nobody waits for the answer. */
      signal: AbortSignal;
    },
  ) => Promise<{
    members: readonly Member[];
    /** How many the search and the filters leave, on all pages. */
    matching: number;
  }>;
}

const none: readonly string[] = [];
const everybody: MembersQuery = {
  page: 1,
  pageSize: 25,
  search: "",
  sort: null,
  role: [],
  status: [],
  twoFactor: [],
};

/** The query of a table that is searched, filtered and sorted by its server. */
export function queryOf({ page, pageSize, search, sort, filters }: DataTableState): MembersQuery {
  const chosen = <Value extends string>(column: string) => {
    const value = filters.find(({ field }) => field === column)?.value;
    return (Array.isArray(value) ? value : value ? [value] : []) as Value[];
  };
  const [first] = sort;
  return {
    page,
    pageSize: pageSize === "all" ? 100 : pageSize,
    search: search.trim(),
    sort: first
      ? {
          column: first.column as NonNullable<MembersQuery["sort"]>["column"],
          direction: first.direction,
        }
      : null,
    role: chosen("role"),
    status: chosen("status"),
    twoFactor: chosen("twoFactor"),
  };
}

const keys = new WeakMap<object, string>();
/** Two lists are the same when the same stands in them, also when a page makes a new one each time. */
function keyOf(list: object): string {
  const known = keys.get(list);
  if (known !== undefined) return known;
  const key = JSON.stringify(list);
  keys.set(list, key);
  return key;
}

/** What has worked here counts until the page hands in something else, and is over then for good. */
export function useKept<List extends object>(given: List) {
  const handed = keyOf(given);
  const [kept, setKept] = useState({ of: handed, is: given });
  if (kept.of !== handed) setKept({ of: handed, is: given });
  return [
    kept.of === handed ? kept.is : given,
    (update: (list: List) => List) => setKept(({ of, is }) => ({ of, is: update(is) })),
  ] as const;
}

interface Held {
  /** What the page had handed in by then. */
  of: string;
  /** Everybody, or those of a long list who were on a page so far. */
  list: readonly Member[];
  total: number;
  owners: number;
  /** One more whenever a page of a long list isn't right any more. */
  version: number;
}

const add = (all: readonly Member[], some: readonly Member[]) => {
  const ids = new Set(some.map(({ id }) => id));
  return [...all.filter(({ id }) => !ids.has(id)), ...some];
};

/** The people this browser knows, and how many there are, with what has been changed here. */
export function useMembers(
  given: readonly Member[],
  paging: MembersPaging | null,
  roles: readonly MemberRole[],
) {
  const { total = 0, owners = 0 } = paging ?? {};
  const isPaged = paging !== null;
  const handed = [keyOf(given), total, owners].join(" ");
  const [held, setHeld] = useState<Held>({ of: handed, list: given, total, owners, version: 0 });
  let now = held;
  if (held.of !== handed) {
    // Somebody may be on page three. Whoever was on a page before is still known by name.
    const list = isPaged ? add(held.list, given) : given;
    now = { of: handed, list, total, owners, version: held.version + 1 };
    setHeld(now);
  }

  /** Counts the changes, so that a page that was asked for before one can't take it back. */
  const clock = useRef(0);
  const touched = useRef(new Map<string, number>());
  const change = (ids: readonly string[], apply: (person: Member) => Member | null) => {
    clock.current += 1;
    for (const id of ids) touched.current.set(id, clock.current);
    setHeld((last) => {
      let { total, owners } = last;
      let hasGone = false;
      const list = last.list.flatMap((person) => {
        if (!ids.includes(person.id)) return person;
        const next = apply(person);
        if (!next) {
          total -= 1;
          hasGone = true;
        }
        owners += Number(next !== null && owns(next, roles)) - Number(owns(person, roles));
        return next ?? [];
      });
      return { ...last, list, total, owners, version: last.version + Number(hasGone) };
    });
  };
  /** Takes in a page. `since` is what `clock` said when it was asked for. */
  const learn = (page: readonly Member[], since: number) => {
    const isNews = ({ id }: Member) => (touched.current.get(id) ?? 0) <= since;
    setHeld((last) => ({ ...last, list: add(last.list, page.filter(isNews)) }));
  };

  return {
    members: now.list,
    total: isPaged ? now.total : now.list.length,
    owners: isPaged ? now.owners : now.list.filter((one) => owns(one, roles)).length,
    version: now.version,
    change,
    learn,
    clock,
  };
}

export type Learn = ReturnType<typeof useMembers>["learn"];

interface Page {
  of: string;
  ids: readonly string[];
  matching: number;
}

interface PageOptions {
  paging: MembersPaging | null;
  pageSize: number;
  /** The ids of the page that came with the app's page. */
  first: readonly string[];
  total: number;
  version: number;
  clock: { readonly current: number };
  learn: Learn;
}

/** Asks for a page of a long list when it is wanted. The one that was asked for last may answer. */
export function usePage(options: PageOptions) {
  const { paging, pageSize, first, total, version } = options;
  const [query, setQuery] = useState<MembersQuery>(() => ({ ...everybody, pageSize }));
  const wanted = [JSON.stringify(query), version].join(" ");
  const [tries, setTries] = useState(0);
  const [failed, setFailed] = useState<string>();
  // The first page came with the app's own, unless it brought nobody.
  const [page, setPage] = useState<Page | undefined>(
    first.length > 0
      ? { of: [JSON.stringify(query), 0].join(" "), ids: first, matching: total }
      : undefined,
  );

  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const show = useCallback(
    (next: MembersQuery) =>
      setQuery((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next)),
    [],
  );
  const isPaged = paging !== null;
  const isThere = page?.of === wanted;
  // biome-ignore lint/correctness/useExhaustiveDependencies: another try asks for the same again
  useEffect(() => {
    if (!isPaged || isThere) return;
    const { paging, clock, learn } = latest.current;
    const request = new AbortController();
    const { signal } = request;
    const since = clock.current;
    paging
      ?.load(query, { signal })
      .then(({ members, matching }) => {
        if (signal.aborted) return;
        learn(members, since);
        setFailed(undefined);
        setPage({ of: wanted, ids: members.map(({ id }) => id), matching });
      })
      .catch((error) => {
        if (signal.aborted) return;
        console.error(error);
        setFailed(wanted);
      });
    return () => request.abort();
  }, [isPaged, isThere, query, wanted, tries]);

  const hasFailed = isPaged && !isThere && failed === wanted;
  return {
    // The rows of the page before would stand under this one's number.
    ids: hasFailed ? none : (page?.ids ?? first),
    matching: page?.matching,
    isLoading: isPaged && !isThere && failed !== wanted,
    hasFailed,
    show,
    retry: () => {
      setFailed(undefined);
      setTries((count) => count + 1);
    },
  };
}
