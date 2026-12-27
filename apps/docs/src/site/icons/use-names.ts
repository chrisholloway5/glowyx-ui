"use client";

import { useEffect, useMemo, useState } from "react";
import { type NameRow, readyInSteps } from "../find-pieces";
import { pause } from "../pause";
import { loadNames, loadTags, namesHere, tagsHere } from "./load";
import { type IconEntry, type IconList, iconRows, type Tags } from "./rows";

/**
 * The names of all icons and what else people call them, fetched once somebody may need them:
 * `wanted`. Until they are here, there are those that stand in the page: `own`.
 */
export function useNames(
  own: IconList,
  wanted: boolean,
): {
  list: IconList;
  tags: Tags | undefined;
  /** As the search takes them. */
  rows: readonly NameRow[];
  byId: ReadonlyMap<string, IconEntry>;
  /** Every icon is in the list. */
  whole: boolean;
  /** What will come has come, so that nothing found is an answer. */
  settled: boolean;
  /** The names didn't come. */
  failed: boolean;
  retry: () => void;
} {
  const [all, setAll] = useState(namesHere);
  const [tags, setTags] = useState(tagsHere);
  const [failed, setFailed] = useState<"names" | "tags">();
  const [turn, setTurn] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `turn` asks again after a failure
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    setFailed(undefined);
    const names = loadNames();
    names.then(
      (list) => {
        if (current) setAll(list);
      },
      () => {
        if (current) setFailed("names");
      },
    );
    // After the names, which more depends on.
    names.then(loadTags).then(
      (loaded) => {
        if (current) setTags(loaded);
      },
      () => {
        if (current) setFailed((before) => before ?? "tags");
      },
    );
    return () => {
      current = false;
    };
  }, [wanted, turn]);

  const list = all ?? own;
  const rows = useMemo(() => iconRows(list, tags), [list, tags]);
  const byId = useMemo(
    () =>
      new Map(
        list.flatMap(([category, icons]) =>
          icons.map((icon): [string, IconEntry] => [icon[0], { icon, category }]),
        ),
      ),
    [list],
  );
  // The first search among thousands of names would hold up the keys for half a second.
  useEffect(() => {
    if (!tags) return;
    let gone = false;
    readyInSteps(rows, pause, () => gone);
    return () => {
      gone = true;
    };
  }, [rows, tags]);

  return {
    list,
    tags,
    rows,
    byId,
    whole: all !== undefined,
    settled: all !== undefined && (tags !== undefined || failed === "tags"),
    failed: failed === "names",
    retry: () => setTurn((before) => before + 1),
  };
}
