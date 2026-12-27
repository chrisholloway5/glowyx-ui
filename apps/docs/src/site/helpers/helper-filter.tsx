"use client";

import { type ReactNode, useDeferredValue, useEffect, useRef, useState } from "react";
import { FilterBar } from "../filter-bar";
import { NothingFits } from "../piece-finder";

const nothing = () => {};

/** Whether each of the words stands somewhere in the text. */
export function hasAll(text: string, words: string): boolean {
  const all = text.toLowerCase();
  return words
    .toLowerCase()
    .split(/\s+/)
    .every((word) => all.includes(word));
}

/** A list with a filter over it that hides each `[data-piece]` whose text hasn't got the words. */
export function HelperFilter({ total, children }: { total: number; children: ReactNode }) {
  const [typed, setTyped] = useState("");
  const [fitting, setFitting] = useState(total);
  const words = useDeferredValue(typed).trim();
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let count = 0;
    for (const piece of list.current?.querySelectorAll<HTMLElement>("[data-piece]") ?? []) {
      piece.hidden = !hasAll(piece.textContent ?? "", words);
      if (!piece.hidden) count++;
    }
    setFitting(count);
  }, [words]);

  return (
    <div className="flex flex-col gap-8">
      <FilterBar label="Filter helpers" value={typed} onValueChange={setTyped} onFocus={nothing}>
        <p role="status" className="shrink-0 text-muted-foreground text-sm tabular-nums">
          {words ? `${fitting} of ${total}` : ""}
        </p>
      </FilterBar>
      {fitting === 0 ? <NothingFits words={words} /> : null}
      <div ref={list}>{children}</div>
    </div>
  );
}
