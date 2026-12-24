"use client";

import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { FilterBar } from "./filter-bar";
import { findPieces } from "./find-pieces";
import { useListQuery } from "./list-query";
import { LoadFailed } from "./load-failed";
import { NothingFits } from "./piece-finder";
import { usePieceRows } from "./piece-rows";
import type { Folder } from "./search/rows";

const NAMES: readonly string[] = [];

/**
 * A list that has all its pieces in the page, `[data-piece]` each, with a filter over it that hides
 * what doesn't fit. They keep their order, so that a glance finds a piece where it was.
 */
export function ListFilter({
  folder,
  tag,
  total,
  noun,
  children,
}: {
  /** Whose names it goes through: "components", "hooks". */
  folder: Folder;
  /** The category, as the names have it. Without one, all of the folder. */
  tag?: string;
  total: number;
  /** What the pieces are called: "charts". */
  noun: string;
  children: ReactNode;
}) {
  const [{ q }, change] = useListQuery(NAMES);
  const [focused, setFocused] = useState(false);
  const words = useDeferredValue(q).trim();
  const { rows, failed, retry } = usePieceRows(folder, focused || words !== "");
  const list = useRef<HTMLDivElement>(null);

  const fits = useMemo(() => {
    if (!words || !rows) return;
    const own = tag === undefined ? rows : rows.filter((row) => row[3] === tag);
    return new Set(findPieces(own, words).map(([id]) => id));
  }, [rows, words, tag]);

  useEffect(() => {
    for (const piece of list.current?.querySelectorAll<HTMLElement>("[data-piece]") ?? [])
      piece.hidden = fits !== undefined && !fits.has(piece.dataset.piece ?? "");
  }, [fits]);

  return (
    <div className="flex flex-col gap-8">
      <FilterBar
        label={`Filter ${noun}`}
        value={q}
        onValueChange={(next) => change({ q: next })}
        onFocus={() => setFocused(true)}
      >
        <p role="status" className="shrink-0 text-muted-foreground text-sm tabular-nums">
          {fits ? `${fits.size} of ${total}` : ""}
        </p>
      </FilterBar>
      {failed && words ? <LoadFailed what="list" retry={retry} /> : null}
      {fits?.size === 0 ? <NothingFits words={words} /> : null}
      <div ref={list}>{children}</div>
    </div>
  );
}
