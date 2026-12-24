import { cn } from "cn";
import type { CSSProperties } from "react";
import type {
  SequenceActor,
  SequenceBar,
  SequenceMessageKind,
} from "../../lib/sequence-diagram-rows.js";

/*
 * Everything that begins with @[32rem]/steps: draws the columns. The container of that name is there for "auto", is never
 * narrower for "columns", and is missing for "list", so the three share their markup, and a server knows the right one.
 *
 * Line 1 of the grid is the edge, and an actor's life line runs along the line of its place + 2. Every row has the same
 * columns. In a message's row the arrow is the border between the text and a little room, where bars begin and end.
 */
export const columns =
  "@[32rem]/steps:grid @[32rem]/steps:[grid-template-columns:var(--glowyx-sequence-diagram-columns)]";
export const placed = "@[32rem]/steps:[grid-column:var(--glowyx-sequence-diagram-place)]";
const drawing = "pointer-events-none hidden @[32rem]/steps:block";

export const placeOf = (from: number, to: number) =>
  ({
    "--glowyx-sequence-diagram-place": `${Math.min(from, to) + 2} / ${Math.max(from, to) + (from === to ? 3 : 2)}`,
  }) as CSSProperties;

/** The life lines of a row, and the bars on them. */
export function LifeLines({
  actors,
  bars,
}: {
  actors: readonly SequenceActor[];
  bars: readonly SequenceBar[];
}) {
  return (
    <>
      {actors.map(({ id }, i) => (
        <span
          key={id}
          data-slot="sequence-diagram-life-line"
          aria-hidden="true"
          className={cn(
            drawing,
            "-ms-px w-0 border-muted-foreground/50 border-s border-dashed forced-colors:border-[CanvasText]",
          )}
          style={{ gridColumnStart: i + 2, gridRow: "1 / -1" }}
        />
      ))}
      {bars.map(({ actor, depth, part }) => (
        <span
          key={`${actor} ${depth} ${part}`}
          data-slot="sequence-diagram-bar"
          data-part={part}
          aria-hidden="true"
          className={cn(
            drawing,
            "w-2.5 border-muted-foreground border-x bg-muted [print-color-adjust:exact]",
            (part === "start" || part === "short") && "rounded-t-[2px] border-t",
            (part === "end" || part === "short") && "rounded-b-[2px] border-b",
          )}
          style={{
            gridColumnStart: actor + 2,
            gridRow: part === "end" ? "1" : part === "whole" ? "1 / -1" : "2",
            marginInlineStart: depth * 4 - 5,
            // Over the seam between two rows, where a browser may round a gap in.
            marginBottom: part === "end" || part === "short" ? 0 : -1,
          }}
        />
      ))}
    </>
  );
}

/** From one life line to the other. Its head points along the reading direction or against it. */
export function Arrow({
  from,
  to,
  kind,
  bars,
  className,
}: {
  from: number;
  to: number;
  kind: SequenceMessageKind;
  bars: readonly SequenceBar[];
  className: string;
}) {
  const self = from === to;
  const onward = to > from;
  // It ends at the edge of a bar, and not under it.
  const inset = (actor: number) => {
    const on = bars.filter((bar) => bar.actor === actor);
    return on.length === 0 ? 1 : 5 + (actor === Math.min(from, to) ? 4 * (on.length - 1) : 0);
  };
  const stop = kind === "lost" ? "18%" : inset(to);
  return (
    <span
      data-slot="sequence-diagram-arrow"
      data-kind={kind}
      aria-hidden="true"
      className={cn(
        drawing,
        placed,
        "relative row-start-1 self-end border-current",
        self ? "h-5 w-7 rounded-e-md border-[1.5px] border-s-0" : "h-0 border-t-[1.5px]",
        kind === "answer" && "border-dashed",
        className,
      )}
      style={
        self
          ? { ...placeOf(from, to), marginInlineStart: inset(from) }
          : {
              ...placeOf(from, to),
              marginInlineStart: onward ? inset(from) : stop,
              marginInlineEnd: onward ? stop : inset(from),
            }
      }
    >
      <svg
        data-slot="sequence-diagram-head"
        aria-hidden="true"
        viewBox="0 0 10 10"
        className={cn(
          "absolute size-2.5 overflow-visible stroke-[1.5px] stroke-current",
          self ? "start-0 -bottom-[5.75px]" : cn("-top-[5.75px]", onward ? "end-0" : "start-0"),
          onward ? "rtl:-scale-x-100" : "-scale-x-100 rtl:scale-x-100",
          kind === "call" ? "fill-current" : "fill-none",
        )}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          data-slot="sequence-diagram-head-shape"
          d={
            kind === "lost"
              ? "M6 1L14 9M14 1L6 9"
              : kind === "call"
                ? "M2 1.5L9 5L2 8.5Z"
                : "M4 1L9.2 5L4 9"
          }
        />
      </svg>
    </span>
  );
}
