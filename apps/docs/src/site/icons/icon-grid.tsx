"use client";

import { type KeyboardEvent, memo, type RefObject, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { LoadFailed } from "../load-failed";
import { SiteLink } from "../site-link";
import { type Art, cssColor, type IconStyle, inside, type Look, type Shapes } from "./art";
import { type Place, placeAt } from "./keys";
import { columnsOf, type Range, useNear } from "./near";
import type { IconEntry } from "./rows";
import { useShapes } from "./use-shapes";

/** Icons under a heading. */
export interface IconGroup {
  id: string;
  title: string;
  icons: readonly IconEntry[];
  /** How many it has, while `icons` are only the first of them. */
  count?: number;
  /** The page that has these alone. */
  href?: string;
  /** The heading is for screen readers alone. */
  quiet?: boolean;
  /** What somebody typed found these. */
  found?: boolean;
}

/**
 * The classes of all cells, once on their list: written on each of hundreds, they would weigh more
 * than the names. A cell's size comes from its list alone (`contain-strict`) and its icon takes what
 * the name leaves, so another size changes one value of each list and nothing in the cells.
 * `content-visibility` would save a little more, and take the names out of Chrome's accessibility tree.
 */
const listClass = [
  "relative grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.75rem),1fr))] overflow-hidden rounded-lg border border-border",
  "[&>li]:-me-px [&>li]:-mb-px [&>li]:contain-strict [&>li]:relative [&>li]:border-border [&>li]:border-e [&>li]:border-b",
  "[&_button]:absolute [&_button]:inset-0 [&_button]:cursor-pointer [&_button]:text-xs [&_button]:leading-4",
  "[&_button]:scroll-mt-20 @2xl:[&_button]:scroll-mt-40 [&_button]:scroll-mb-6",
  "[&_button:hover]:bg-muted [&_button:focus-visible]:outline-hidden [&_button:focus-visible]:ring-[3px] [&_button:focus-visible]:ring-ring [&_button:focus-visible]:ring-inset forced-colors:[&_button:focus-visible]:outline-2 forced-colors:[&_button:focus-visible]:-outline-offset-2",
  "[&_svg]:absolute [&_svg]:inset-x-0 [&_svg]:top-4 [&_svg]:mx-auto [&_svg]:h-[calc(100%-4.75rem)] [&_svg]:fill-none",
  "[&_span]:line-clamp-2 [&_span]:absolute [&_span]:inset-x-1 [&_span]:bottom-2.5 [&_span]:h-8 [&_span]:wrap-anywhere [&_span]:text-center [&_span]:text-muted-foreground [&_button:hover_span]:text-foreground",
].join(" ");

/** A row: the icon, and what `listClass` keeps for the space round it and two lines of its name. */
const rowOf = (size: number) => `calc(${size}px + 4.75rem)`;

/** The rows of icons that a list leaves out, as space. */
const rowsHigh = (rows: number, size: number) =>
  rows > 0 ? `calc(${rows} * (${size}px + 4.75rem))` : undefined;

/** So many icons are all in the page, and so is a category of any size. Of more, only those near the window are. */
const MOST = 120;

const Cell = memo(function Cell({
  id,
  title,
  mirror,
  art,
  style,
  reachable,
  row,
  column = 0,
  columns = 1,
  size = 0,
}: {
  id: string;
  title: string;
  mirror: boolean;
  art: Art | undefined;
  /** The style of `art`, once the page is awake. */
  style: IconStyle | undefined;
  reachable: boolean;
  /** Its place, for one that stands alone outside the rows that are drawn. */
  row?: number;
  column?: number;
  columns?: number;
  size?: number;
}) {
  return (
    <li
      style={
        row === undefined
          ? undefined
          : {
              position: "absolute",
              top: `calc(${row} * (${size}px + 4.75rem))`,
              insetInlineStart: `${(column / columns) * 100}%`,
              width: `calc(${100 / columns}% + 1px)`,
              height: `calc(${size}px + 4.75rem + 1px)`,
            }
      }
    >
      <button type="button" data-icon={id} tabIndex={reachable ? 0 : -1}>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          data-drawn={art && style && `${style} ${id}`}
          className={mirror ? "rtl:-scale-x-100" : undefined}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: paths of our own drawings
          dangerouslySetInnerHTML={{ __html: art ? inside(art) : "" }}
        />
        <span>{title}</span>
      </button>
    </li>
  );
});

/**
 * The icons of the groups, each a button with its name. Of a great many only those near the window
 * are there, and the lists are as high as if all were. One Tab stop: the arrow keys move from there.
 */
export const IconGrid = memo(function IconGrid({
  root,
  groups,
  first,
  whole,
  style,
  look,
  opened,
  onOpen,
  onWarm,
}: {
  root: RefObject<HTMLDivElement | null>;
  groups: readonly IconGroup[];
  /** The shapes that stand in the HTML, in outline. */
  first: Shapes;
  /** The category that the page is about. `first` has every icon of it. */
  whole: string | undefined;
  style: IconStyle;
  look: Look;
  /** The icon that is open or was last. Its button is there, to get the focus back. */
  opened: string | undefined;
  onOpen: (id: string) => void;
  /** Somebody points at an icon, or reaches one: soon it may be opened. */
  onWarm: () => void;
}) {
  const [active, setActive] = useState<string>();
  const counts = groups.map(({ icons }) => icons.length);
  const all =
    (groups.length === 1 && !groups[0]?.found) ||
    counts.reduce((sum, count) => sum + count, 0) <= MOST;
  const { columns, ranges } = useNear(root, counts);
  const near = new Set(
    groups.flatMap(({ icons }, list) =>
      icons.slice(...(ranges[list] ?? [0, 0])).map(({ category }) => category),
    ),
  );
  // Before the page has been looked at, nobody knows what is near.
  const { drawnOf, waiting, failed, retry } = useShapes({
    style,
    near: columns > 0 ? [...near].sort() : [],
    first,
    whole,
    // Each letter of a word finds icons of other categories, and only the last one's are wanted.
    rest: groups[0]?.found ? 150 : 0,
  });

  const places = useMemo(() => {
    const find = (id: string | undefined): Place | undefined => {
      if (!id) return;
      for (const [list, { icons }] of groups.entries()) {
        const at = icons.findIndex(({ icon }) => icon[0] === id);
        if (at >= 0) return { list, at };
      }
    };
    return { opened: find(opened), active: find(active) };
  }, [groups, opened, active]);
  const stop = places.active ?? { list: 0, at: 0 };
  const idAt = ({ list, at }: Place) => groups[list]?.icons[at]?.icon[0];

  /** The icons of one list that are in the page: those near the window, and one for the focus. */
  const placesIn = (list: number, [from, to]: Range): readonly number[] => {
    const count = counts[list] ?? 0;
    if (all) return Array.from({ length: count }, (_, at) => at);
    const kept = [stop, places.opened]
      .flatMap((place) => (place?.list === list ? [place.at] : []))
      .filter((at) => (at < from || at >= to) && at < count);
    const rows = Array.from({ length: to - from }, (_, at) => from + at);
    return [...new Set([...kept, ...rows])].sort((a, b) => a - b);
  };

  const iconOf = (target: EventTarget) =>
    (target as Element).closest<HTMLElement>("[data-icon]") ?? undefined;

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const from = iconOf(event.target);
    const list = from?.closest("ul");
    if (!list || !places.active || event.altKey || event.shiftKey) return;
    const rtl = getComputedStyle(list).direction === "rtl";
    const to = placeAt(counts, columnsOf(list), places.active, event, rtl);
    const id = to && idAt(to);
    if (!id) return;
    event.preventDefault();
    // Its button may not be there yet.
    flushSync(() => setActive(id));
    root.current?.querySelector<HTMLElement>(`[data-icon="${id}"]`)?.focus();
  }

  return (
    <>
      {failed ? (
        <div className="pb-6">
          <LoadFailed what="style" retry={retry} />
        </div>
      ) : null}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the buttons in it take the keys and the clicks, and this hears them for all */}
      <div
        ref={root}
        aria-busy={waiting || undefined}
        // On a quick line the style is there before anything fades.
        className="flex flex-col gap-10 transition-opacity duration-150 aria-busy:opacity-40 aria-busy:delay-200"
        style={
          {
            color: cssColor(look.color),
            ...(look.tone && { "--glowyx-icon-tone": look.tone / 100 }),
          } as React.CSSProperties
        }
        onClick={(event) => {
          const id = iconOf(event.target)?.dataset.icon;
          if (id) onOpen(id);
        }}
        onFocus={(event) => {
          const id = iconOf(event.target)?.dataset.icon;
          if (id) setActive(id);
          onWarm();
        }}
        onPointerOver={onWarm}
        onKeyDown={move}
      >
        {groups.map(({ id, title, icons, count, href, quiet }, list) => {
          const range = ranges[list] ?? [0, 0];
          const rows = columns > 0 && !all ? Math.ceil(icons.length / columns) : 0;
          const [before, after] =
            rows > 0
              ? range[1] > 0
                ? [range[0] / columns, rows - Math.ceil(range[1] / columns)]
                : [0, rows]
              : [0, 0];
          return (
            <section
              key={id}
              aria-labelledby={id}
              // Without script only the first category is drawn here, and the others on their pages.
              className="flex flex-col gap-3 [@media(scripting:none)]:not-first:hidden"
            >
              <h2
                id={id}
                className={
                  quiet
                    ? "sr-only"
                    : "flex text-foreground @2xl:scroll-mt-40 scroll-mt-20 flex-wrap items-baseline gap-x-2 font-semibold text-lg"
                }
              >
                {href ? (
                  <SiteLink
                    href={href}
                    className="rounded-sm decoration-border underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                  >
                    {title}
                  </SiteLink>
                ) : (
                  title
                )}
                <span className="font-normal text-muted-foreground text-sm tabular-nums">
                  {(count ?? icons.length).toLocaleString("en")}
                </span>
              </h2>
              <ul
                className={listClass}
                style={{
                  gridAutoRows: rowOf(look.size),
                  paddingTop: rowsHigh(before, look.size),
                  paddingBottom: rowsHigh(after, look.size),
                }}
              >
                {placesIn(list, range).map((at) => {
                  const entry = icons[at] as IconEntry;
                  const [icon, name, mirror] = entry.icon;
                  const drawn = drawnOf(entry);
                  const alone = !all && columns > 0 && (at < range[0] || at >= range[1]);
                  return (
                    <Cell
                      key={icon}
                      id={icon}
                      title={name}
                      mirror={mirror === 1}
                      art={drawn?.art}
                      style={columns > 0 ? drawn?.style : undefined}
                      reachable={list === stop.list && at === stop.at}
                      {...(alone && {
                        row: Math.floor(at / columns),
                        column: at % columns,
                        columns,
                        size: look.size,
                      })}
                    />
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
});
