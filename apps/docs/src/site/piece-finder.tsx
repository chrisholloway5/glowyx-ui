"use client";

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TabNav,
  TabNavLink,
  Toggle,
} from "glowyx-ui";
import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { DrawnItem } from "../content/item.ts";
import { chipClass } from "./chosen";
import { FilterBar } from "./filter-bar";
import { findPieces, type NameRow } from "./find-pieces";
import { focusFilter } from "./focus-on-navigate";
import { useListQuery } from "./list-query";
import { LoadFailed } from "./load-failed";
import { pictureSizes, pictureSrc } from "./picture-src";
import { usePieceRows } from "./piece-rows";
import { PieceTile } from "./piece-tile";
import { PlayOnPoint } from "./play-on-point";
import { openSearch } from "./search/open";

/** A category of the page: its id is the address of its section. */
export interface FinderSection {
  id: string;
  title: string;
  kind: DrawnItem["kind"];
  count: number;
}

const NAMES = ["category", "kind", "new"];
/** Rows of four, three and two fill up with it. */
const STEP = 48;
const ANY = "";
/** The section with every piece as a plain link. */
export const BY_NAME = "by-name";

/** The picture of a row, in the mode of the page. `Picture` is for the server, which knows which exist. */
function RowPicture({ row: [id, , , , flags] }: { row: NameRow }) {
  if (!flags.includes("p")) return <span className="block aspect-8/5 bg-muted" />;
  return (["light", "dark"] as const).map((mode) => (
    // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
    <img
      key={mode}
      src={pictureSrc(id, mode)}
      alt=""
      {...pictureSizes.piece}
      loading="lazy"
      decoding="async"
      className={`aspect-8/5 h-auto w-full bg-muted object-cover ${mode === "light" ? "dark:hidden" : "hidden dark:block"}`}
    />
  ));
}

/** What fits, the best first, as many as asked for. */
function Found({
  rows,
  shown,
  onMore,
}: {
  rows: readonly NameRow[];
  shown: number;
  onMore: () => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  /** The first tile that "Show more" brings, which then takes the focus: the button may be gone. */
  const next = useRef<number>(undefined);
  useEffect(() => {
    if (next.current === undefined) return;
    list.current?.querySelectorAll("a")[next.current]?.focus();
    next.current = undefined;
  });
  const left = rows.length - shown;
  return (
    <>
      <ul ref={list} className="piece-grid">
        {rows.slice(0, shown).map((row) => (
          <PieceTile
            key={row[0]}
            id={row[0]}
            href={`/docs/components/${row[0]}/`}
            title={row[1]}
            fresh={row[4].includes("n")}
            picture={<RowPicture row={row} />}
            plays={row[4].includes("m")}
          >
            <p>{row[3]}</p>
          </PieceTile>
        ))}
      </ul>
      {left > 0 ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => {
            next.current = shown;
            onMore();
          }}
        >
          Show {Math.min(STEP, left)} more of {rows.length}
        </Button>
      ) : null}
    </>
  );
}

/**
 * All components, to be found by eye or by words. The page's own sections come from the server, with
 * the first pieces of each category. As soon as something is typed or chosen, what fits from all
 * pieces takes their place: `?q=`, `?category=`, `?kind=` and `?new=1` in the address say the same.
 */
export function PieceFinder({
  sections,
  total,
  fresh,
  children,
}: {
  sections: readonly FinderSection[];
  total: number;
  /** How many pieces npm doesn't have yet. */
  fresh: number;
  children: ReactNode;
}) {
  const [query, change] = useListQuery(NAMES);
  const [focused, setFocused] = useState(false);
  const category = sections.find(({ id }) => id === query.values.category);
  const kind = sections.find((section) => section.kind === query.values.kind)?.kind;
  const onlyNew = query.values.new === "1";
  const words = useDeferredValue(query.q);
  const wanted = Boolean(words.trim() || category || kind || onlyNew);
  const { rows, failed, retry } = usePieceRows("components", focused || wanted);

  const found = useMemo(() => {
    if (!wanted || !rows) return;
    const titles = new Set(
      sections
        .filter(
          (section) => (!category || section === category) && (!kind || section.kind === kind),
        )
        .map(({ title }) => title),
    );
    return findPieces(rows, words).filter(
      ([, , , tag, flags]) => titles.has(tag) && (!onlyNew || flags.includes("n")),
    );
  }, [rows, words, wanted, sections, category, kind, onlyNew]);

  const top = useRef<HTMLDivElement>(null);
  const changed = useRef(false);
  const set: typeof change = (next) => {
    changed.current = true;
    change(next);
  };
  // Another list begins at its beginning, also for somebody who was far down the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each list
  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    const start = top.current;
    if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView();
  }, [found]);

  const options = [
    { value: ANY, label: "Category" },
    ...sections.map(({ id, title }) => ({ value: id, label: title })),
  ];
  const narrow = category || kind || onlyNew || query.q;

  return (
    <div className="flex flex-col gap-8">
      <div ref={top} className="-mt-8 scroll-mt-0" />
      <FilterBar
        label="Filter by name or job"
        value={query.q}
        onValueChange={(q) => set({ q })}
        onFocus={() => setFocused(true)}
      >
        {/* While something is typed or chosen the sections aren't there to go to. */}
        {found ? null : (
          <TabNav
            label="Categories"
            size="sm"
            spy={[...sections.map(({ id }) => id), BY_NAME]}
            className="finder-strip hidden flex-1 border-b-0 lg:block [&_[data-slot=tab-nav-mark]]:bg-foreground [&_[data-slot=tab-nav-mark]]:shadow-none"
          >
            {sections.map(({ id, title, count }) => (
              <TabNavLink key={id} href={`#${id}`}>
                {title} <small>{count}</small>
              </TabNavLink>
            ))}
            <TabNavLink href={`#${BY_NAME}`}>All by name</TabNavLink>
          </TabNav>
        )}
        <div data-needs-script="" className={found ? "contents" : "contents lg:hidden"}>
          <Select
            items={options}
            value={category?.id ?? ANY}
            onValueChange={(value) => set({ values: { category: value ?? ANY, kind: "" } })}
          >
            <SelectTrigger aria-label="Category" className="min-w-0 flex-1 sm:max-w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {value === ANY ? "All categories" : label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {fresh > 0 ? (
          <Toggle
            size="sm"
            pressed={onlyNew}
            onPressedChange={(on) => set({ values: { new: on ? "1" : "" } })}
            data-needs-script=""
            className={`${chipClass} shrink-0 max-sm:hidden`}
          >
            New <span className="tabular-nums">{fresh}</span>
          </Toggle>
        ) : null}
      </FilterBar>

      <div className={found ? "flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" : "contents"}>
        <p role="status" className={found ? "text-muted-foreground" : "sr-only"}>
          {found ? `${found.length} of ${total} components` : ""}
        </p>
        {found && narrow ? (
          <Button
            variant="outline"
            size="sm"
            onClick={(press) => {
              set({ q: "", values: { category: "", kind: "", new: "" } });
              focusFilter(press);
            }}
          >
            Show all again
          </Button>
        ) : null}
      </div>

      {failed && wanted ? <LoadFailed what="list" retry={retry} /> : null}
      {found?.length === 0 ? <NothingFits words={words.trim()} /> : null}
      <PlayOnPoint>
        {found && found.length > 0 ? (
          <Found
            rows={found}
            shown={query.shown || STEP}
            onMore={() => change({ shown: (query.shown || STEP) + STEP })}
          />
        ) : null}
        <div hidden={found !== undefined} className="flex flex-col gap-14">
          {children}
        </div>
      </PlayOnPoint>
    </div>
  );
}

/** Nothing in this list. There is more on the site, and the search knows it. */
export function NothingFits({ words }: { words: string }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p>
        {words ? <>Nothing here fits “{words}”.</> : "Nothing here fits."} Try a shorter word, or
        look among the templates, icons and guides too.
      </p>
      <Button variant="outline" onClick={() => openSearch(words)}>
        Search the whole site
      </Button>
    </div>
  );
}
