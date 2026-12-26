"use client";

import { cn } from "cn";
import { type CSSProperties, type ForwardedRef, forwardRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { colorOf, round } from "../../lib/chart-utils.js";
import { Badge, type BadgeOwnProps } from "../ui/badge.js";
import { ScrollBox } from "../ui/scroll-box.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";

/** How sure one is of a cause. */
export type CauseMark = "likely" | "confirmed" | "ruled-out";

export interface Cause {
  /** Names it in `value`. Default its label, so two causes with one text need one each. */
  id?: string | undefined;
  label: string;
  /** What lies behind it, one step deeper. */
  items?: readonly string[] | undefined;
  /** A word beside it. A cause that is ruled out stays, struck through. */
  mark?: CauseMark | undefined;
}

export interface CauseGroup {
  id: string;
  label: string;
  /** An empty group is drawn too: a place left to fill. */
  items: readonly (string | Cause)[];
}

export interface CauseDiagramOwnProps
  extends Pick<
    ChartFigureProps,
    "description" | "showLabel" | "emptyLabel" | "loading" | "loadingLabel"
  > {
  /** What went wrong. The spine leads to it. */
  problem: string;
  /** The groups, by turns above and below the spine. More than six go on along a second one. */
  causes: readonly CauseGroup[];
  /** Accessible name of the figure. Default the problem. */
  label?: string | undefined;
  /** Makes the problem a heading of this level, 2 to 6. Default a plain text. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** "auto" is a list where the figure is narrower than 44rem. "spine" scrolls sideways there. Default "auto". */
  layout?: "auto" | "spine" | "list" | undefined;
  /** Where the problem stands. The end is the right, and the left on a right-to-left page. Default "end". */
  side?: "end" | "start" | undefined;
  /** A colour for each group, or none. Default "group". */
  colorBy?: "group" | "none" | undefined;
  /** The words of the marks. Default "Likely", "Confirmed" and "Ruled out". */
  markLabels?: Partial<Record<CauseMark, string>> | undefined;
  /** The size of the texts: 12, 14 or 16px. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** The picked cause, by its id or else its text. With it or `onValueChange` causes can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
}

export type CauseDiagramProps = CauseDiagramOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const markBadges: Record<CauseMark, BadgeOwnProps["variant"]> = {
  likely: "secondary",
  confirmed: "default",
  "ruled-out": "outline",
};

const sizes = { sm: "text-xs", md: "text-sm", lg: "text-base" } as const;
/** How large a text is, against the middle one. */
const scales = { sm: 0.86, md: 1, lg: 1.14 } as const;

/*
 * Everything that begins with @[44rem]/causes: draws the spine. The container of that name is there for "auto", is never
 * narrower for "spine", and is missing for "list", so the three share their markup, and a server knows the right one.
 *
 * Each half of the diagram is sheared as one, away from the problem, and each text in it is sheared back. So the bones
 * slant by themselves, however high the texts are, and two that stand side by side can't meet.
 */
const upright = "@[44rem]/causes:[transform:skewX(calc(-1*var(--glowyx-cause-diagram-lean)))]";

const halves = {
  above: {
    group:
      "@[44rem]/causes:justify-end @[44rem]/causes:border-foreground/70 @[44rem]/causes:border-b-2 [--glowyx-cause-diagram-lean:calc(var(--glowyx-cause-diagram-angle)*var(--glowyx-cause-diagram-way))]",
    side: "@[44rem]/causes:origin-bottom",
    bone: "@[44rem]/causes:pt-2 @[44rem]/causes:pb-4",
    name: "origin-bottom",
  },
  below: {
    group:
      "[--glowyx-cause-diagram-lean:calc(-1*var(--glowyx-cause-diagram-angle)*var(--glowyx-cause-diagram-way))]",
    side: "@[44rem]/causes:origin-top @[44rem]/causes:flex-col-reverse",
    bone: "@[44rem]/causes:pt-2 @[44rem]/causes:pb-4",
    name: "origin-top",
  },
} as const;

/** The problem's side: the bones lean away from it, and the causes stand on their far side. */
const sides = {
  end: {
    root: "[--glowyx-cause-diagram-way:1] rtl:[--glowyx-cause-diagram-way:-1] @[44rem]/causes:flex-row-reverse",
    groups: "@[44rem]/causes:ps-(--glowyx-cause-diagram-reach)",
    group: "@[44rem]/causes:pe-6",
    bone: "@[44rem]/causes:border-s-0 @[44rem]/causes:border-e-[1.5px] @[44rem]/causes:ps-0",
    name: "@[44rem]/causes:self-end",
    line: "@[44rem]/causes:ms-auto @[44rem]/causes:pe-5",
  },
  start: {
    root: "[--glowyx-cause-diagram-way:-1] rtl:[--glowyx-cause-diagram-way:1] @[44rem]/causes:flex-row",
    groups: "@[44rem]/causes:pe-(--glowyx-cause-diagram-reach)",
    group: "@[44rem]/causes:ps-6",
    bone: "@[44rem]/causes:ps-0",
    name: "@[44rem]/causes:self-start",
    line: "@[44rem]/causes:me-auto @[44rem]/causes:ps-5",
  },
} as const;

/** Most groups along one spine. Four on each side of it would be too narrow to read. */
const MOST = 6;

/**
 * How high a group is at the most, in rem, so that its lean can be given room before anything is measured. Texts are
 * taken for narrow and wide, since too much room is only a little air.
 */
function heightOf({ items }: CauseGroup, scale: number): number {
  const lines = (text: string) => {
    // A sign of Chinese, Japanese or Korean is as wide as it is high.
    const width = Array.from(text).reduce(
      (sum, sign) => sum + ((sign.codePointAt(0) ?? 0) > 0x2e80 ? 1 : 0.55),
      0,
    );
    return Math.ceil((width * scale) / 9.5);
  };
  return items.reduce<number>((sum, item) => {
    const {
      label,
      mark,
      items: deeper = [],
    } = typeof item === "string" ? { label: item } : (item as Cause);
    const own = lines(label) * 1.25 * scale + (mark ? 1.5 : 0) + 0.75;
    return sum + own + deeper.reduce((all, text) => all + lines(text) * scale + 0.25, 0);
  }, 3.5);
}

/** A problem and its causes by group, along one spine: a cause and effect diagram from a nested list. */
export const CauseDiagram = forwardRef<HTMLElement, CauseDiagramProps>(function CauseDiagram(
  {
    problem,
    causes,
    label = problem,
    headingLevel,
    layout = "auto",
    side = "end",
    colorBy = "group",
    markLabels,
    size = "md",
    value,
    defaultValue = null,
    onValueChange,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const [picked, setPicked] = useOwnState(value, defaultValue, onValueChange);
  const canPick = value !== undefined || onValueChange !== undefined;
  const words = {
    likely: "Likely",
    confirmed: "Confirmed",
    "ruled-out": "Ruled out",
    ...markLabels,
  };

  const spines = Math.max(1, Math.ceil(causes.length / MOST));
  // Shared out evenly, so that eight are four and four, and not six and two.
  const each = Math.ceil(causes.length / spines);
  const columns = Math.max(1, Math.ceil(each / 2));
  const highest = Math.max(1, ...causes.map((group) => heightOf(group, scales[size])));
  // High ones lean less, or they would reach far out.
  const slope = Math.min(0.32, 5 / highest);
  const ways = sides[side];
  const Problem = headingLevel ? (`h${headingLevel}` as const) : "p";

  const diagram = (
    <div
      data-slot="cause-diagram-body"
      className={cn(
        "flex min-w-0 flex-col gap-5 @[44rem]/causes:items-center @[44rem]/causes:gap-0",
        ways.root,
        sizes[size],
      )}
      style={
        {
          "--glowyx-cause-diagram-angle": `${round((Math.atan(slope) * 180) / Math.PI)}deg`,
          "--glowyx-cause-diagram-reach": `${round(slope * highest)}rem`,
          "--glowyx-cause-diagram-columns": columns,
          "--glowyx-cause-diagram-rows": spines * 2,
        } as CSSProperties
      }
    >
      <Problem
        data-slot="cause-diagram-problem"
        className="wrap-break-word min-w-0 rounded-(--glowyx-cause-diagram-radius,--theme(--radius-lg)) border border-foreground/70 bg-card p-3 font-semibold text-card-foreground leading-snug shadow-xs @[44rem]/causes:w-(--glowyx-cause-diagram-problem-width,--spacing(36)) @[44rem]/causes:shrink-0"
      >
        {problem}
      </Problem>
      {spines > 1 ? (
        <div
          data-slot="cause-diagram-trunk"
          aria-hidden="true"
          className="relative hidden w-6 shrink-0 self-stretch @[44rem]/causes:block"
        >
          <span
            data-slot="cause-diagram-trunk-line"
            className={cn(
              "absolute border-foreground/70",
              side === "end" ? "start-0 border-s-2" : "end-0 border-e-2",
            )}
            style={{ top: `calc(${50 / spines}% - 2px)`, bottom: `${50 / spines}%` }}
          />
          <span
            data-slot="cause-diagram-trunk-end"
            className="absolute inset-x-0 top-1/2 -mt-px border-foreground/70 border-t-2"
          />
        </div>
      ) : null}
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
        role="list"
        data-slot="cause-diagram-groups"
        className={cn(
          "grid min-w-0 flex-1 list-none grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-5 @lg:grid-cols-[repeat(2,minmax(0,1fr))]",
          "@[44rem]/causes:grid-rows-[repeat(var(--glowyx-cause-diagram-rows),minmax(0,1fr))] @[44rem]/causes:grid-cols-[repeat(var(--glowyx-cause-diagram-columns),minmax(0,1fr))] @[44rem]/causes:gap-0",
          ways.groups,
        )}
      >
        {causes.map((group, i) => {
          const place = i % each;
          const spine = Math.floor(i / each);
          const row = spine * 2 + (place % 2) + 1;
          // A shorter spine has its free columns at its far end, or it wouldn't reach the problem.
          const free =
            side === "end"
              ? columns - Math.ceil(Math.min(each, causes.length - spine * each) / 2)
              : 0;
          const half = halves[place % 2 ? "below" : "above"];
          return (
            <li
              key={group.id}
              data-slot="cause-diagram-group"
              className={cn(
                "flex min-w-0 flex-col @[44rem]/causes:[grid-area:var(--glowyx-cause-diagram-place)]",
                half.group,
                ways.group,
                row > 2 && place % 2 === 0 && "@[44rem]/causes:pt-6",
              )}
              style={
                {
                  ...colorOf(
                    colorBy === "group" ? seriesStyle(i).color : "var(--muted-foreground)",
                  ),
                  "--glowyx-cause-diagram-place": `${row} / ${free + Math.floor(place / 2) + 1}`,
                } as CSSProperties
              }
            >
              <div
                data-slot="cause-diagram-side"
                className={cn(
                  "flex min-w-0 flex-col items-start @[44rem]/causes:[transform:skewX(var(--glowyx-cause-diagram-lean))]",
                  half.side,
                )}
              >
                <span
                  data-slot="cause-diagram-name"
                  className={cn(
                    "wrap-anywhere max-w-full rounded-(--glowyx-radius-control,calc(var(--radius)*4)) border border-[color-mix(in_oklab,var(--chart-color)_50%,transparent)] bg-[color-mix(in_oklab,var(--chart-color)_12%,var(--card))] px-2.5 py-0.5 font-medium text-card-foreground [print-color-adjust:exact]",
                    half.name,
                    upright,
                    ways.name,
                  )}
                >
                  {group.label}
                </span>
                <div
                  data-slot="cause-diagram-bone"
                  className={cn(
                    "ms-3 min-h-5 min-w-0 self-stretch border-(--chart-color) border-s-[1.5px] py-2 ps-3 forced-colors:border-[CanvasText] @[44rem]/causes:ms-0 @[44rem]/causes:min-h-12",
                    half.bone,
                    ways.bone,
                  )}
                >
                  {group.items.length > 0 ? (
                    <ul
                      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
                      role="list"
                      data-slot="cause-diagram-causes"
                      className="flex list-none flex-col gap-2"
                    >
                      {group.items.map((item, n) => {
                        const cause: Cause = typeof item === "string" ? { label: item } : item;
                        const id = cause.id ?? cause.label;
                        const on = canPick && picked === id;
                        const text = cn(
                          "wrap-anywhere min-w-0",
                          cause.mark === "ruled-out" && "text-muted-foreground line-through",
                        );
                        return (
                          // biome-ignore lint/suspicious/noArrayIndexKey: two causes may have one text
                          <li key={n} data-slot="cause-diagram-cause" className="min-w-0">
                            <div
                              data-slot="cause-diagram-line"
                              data-mark={cause.mark}
                              data-selected={on ? "" : undefined}
                              className={cn(
                                "flex w-fit max-w-full flex-wrap items-center gap-x-1.5 border-[color-mix(in_oklab,var(--chart-color)_55%,transparent)] @[44rem]/causes:max-w-52 @[44rem]/causes:origin-bottom @[44rem]/causes:border-b @[44rem]/causes:pb-0.5",
                                upright,
                                ways.line,
                              )}
                            >
                              {canPick ? (
                                <button
                                  type="button"
                                  data-slot="cause-diagram-button"
                                  aria-pressed={on}
                                  onClick={() => setPicked(on ? null : id)}
                                  className={cn(
                                    text,
                                    "min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm px-1 text-start underline-offset-4 hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                                    on &&
                                      "bg-primary text-primary-foreground [print-color-adjust:exact] hover:bg-primary hover:text-primary-foreground forced-colors:underline forced-colors:decoration-2",
                                  )}
                                >
                                  {cause.label}
                                </button>
                              ) : (
                                <span data-slot="cause-diagram-text" className={text}>
                                  {cause.label}
                                </span>
                              )}
                              {cause.mark ? (
                                <Badge
                                  variant={markBadges[cause.mark]}
                                  className="my-0.5 px-1.5 py-0 text-[0.6875rem]"
                                >
                                  {words[cause.mark]}
                                </Badge>
                              ) : null}
                            </div>
                            {cause.items?.length ? (
                              <ul
                                // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
                                role="list"
                                data-slot="cause-diagram-deeper"
                                className="mt-1 flex list-none flex-col gap-1 text-[0.86em] text-muted-foreground"
                              >
                                {cause.items.map((deeper, d) => (
                                  <li
                                    // biome-ignore lint/suspicious/noArrayIndexKey: two may have one text
                                    key={d}
                                    data-slot="cause-diagram-deeper-cause"
                                    className={cn(
                                      "wrap-anywhere flex w-fit max-w-full gap-1.5 before:mt-[0.7em] before:h-px before:w-2 before:shrink-0 before:bg-current @[44rem]/causes:max-w-52 forced-colors:before:bg-[CanvasText]",
                                      upright,
                                      ways.line,
                                    )}
                                  >
                                    <span data-slot="cause-diagram-deeper-text" className="min-w-0">
                                      {deeper}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot="cause-diagram"
      label={label}
      empty={causes.length === 0}
      data-layout={layout}
      data-side={side}
      data-size={size}
    >
      {layout === "spine" ? (
        <ScrollBox label={label}>
          <div data-slot="cause-diagram-place" className="@container/causes min-w-176">
            {diagram}
          </div>
        </ScrollBox>
      ) : (
        <div
          data-slot="cause-diagram-place"
          className={layout === "list" ? "min-w-0" : "@container/causes min-w-0"}
        >
          {diagram}
        </div>
      )}
    </ChartFigure>
  );
});
