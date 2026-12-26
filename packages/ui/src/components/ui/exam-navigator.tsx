"use client";

import { cn } from "cn";
import { FlagIcon } from "lucide-react";
import { forwardRef, useEffect, useId, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { Button } from "./button.js";
import { Toggle } from "./toggle.js";

export interface ExamNavigatorItem {
  id: string;
  /** What stands in its square. Default: its number, from 1. */
  label?: string | undefined;
  /** Default `"open"`. */
  status?: "open" | "answered" | undefined;
  /** Somebody wants to look at it again. */
  flagged?: boolean | undefined;
  /** The name of the part of the test it belongs to. Those that follow each other stand together. */
  section?: string | undefined;
}

export interface ExamNavigatorLabels {
  /** The name of the navigation. Default "Questions". */
  name: string;
  /** Default `(label) => "Question 7"`. */
  question: (label: string) => string;
  /** Read after a question. Default "answered". */
  answered: string;
  /** Read after a question. Default "not answered". */
  open: string;
  /** Read after a question. Default "marked". */
  flagged: string;
  /** Default `(answered, all) => "12 of 20 answered"`. */
  count: (answered: number, all: number) => string;
  /** Leads to the next open one. Default `(count) => "8 open"`. */
  toOpen: (count: number) => string;
  /** Leads to the next marked one. Default `(count) => "3 marked"`. */
  toFlagged: (count: number) => string;
  /** The button that marks the current question. Default "Look at it again". */
  flag: string;
  /** Said to everybody in a linear test. Default "You can't go back to an earlier question." */
  linear: string;
}

const english: ExamNavigatorLabels = {
  name: "Questions",
  question: (label) => `Question ${label}`,
  answered: "answered",
  open: "not answered",
  flagged: "marked",
  count: (answered, all) => `${answered} of ${all} answered`,
  toOpen: (count) => `${count} open`,
  toFlagged: (count) => `${count} marked`,
  flag: "Look at it again",
  linear: "You can't go back to an earlier question.",
};

export interface ExamNavigatorOwnProps {
  /** All questions in their order. */
  items: readonly ExamNavigatorItem[];
  /** The id of the question on the page, when you keep it yourself. */
  value?: string | undefined;
  /** The one at the start. Default: the first. */
  defaultValue?: string | undefined;
  /** Runs when somebody goes to another question. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Shows a button that marks the current question, and runs when it is pressed. */
  onFlagChange?: ((id: string, flagged: boolean) => void) | undefined;
  /** A test without a way back: only the next question can be pressed. Default `false`. */
  linear?: boolean | undefined;
  /** Squares in rows, or one row that scrolls. Default `"grid"`. */
  layout?: "grid" | "row" | undefined;
  /** Says how many are answered, open and marked, and leads to them. Default `true`. */
  summary?: boolean | undefined;
  /** 32 or 40px. Under a finger there are always 44. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<ExamNavigatorLabels> | undefined;
}

export type ExamNavigatorProps = ExamNavigatorOwnProps &
  Omit<PartProps<"nav">, keyof ExamNavigatorOwnProps | "children">;

/** Filled for an answer, with a line at its foot. A folded corner for what is marked. */
const square = [
  "relative box-border flex shrink-0 items-center justify-center overflow-hidden rounded-(--glowyx-exam-navigator-radius,--theme(--radius-sm)) border border-input bg-background text-foreground tabular-nums [print-color-adjust:exact]",
  "data-answered:border-primary/40 data-answered:bg-primary/12 forced-colors:data-answered:border-[CanvasText]",
  "data-answered:before:absolute data-answered:before:inset-x-[25%] data-answered:before:bottom-0.75 data-answered:before:h-0.5 data-answered:before:rounded-full data-answered:before:bg-primary forced-colors:data-answered:before:bg-[CanvasText]",
  "data-flagged:after:absolute data-flagged:after:end-0 data-flagged:after:top-0 data-flagged:after:size-[40%] data-flagged:after:[background:linear-gradient(to_bottom_left,var(--glowyx-corner)_50%,transparent_50%)] rtl:data-flagged:after:[background:linear-gradient(to_bottom_right,var(--glowyx-corner)_50%,transparent_50%)]",
  // Dark enough on white, where yellow itself has 1.6:1.
  "[--glowyx-corner:color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] forced-colors:[--glowyx-corner:CanvasText] forced-colors:data-flagged:after:forced-color-adjust-none",
].join(" ");

/** All questions of a test as numbers: which are answered, open, or marked to look at again. */
export const ExamNavigator = forwardRef<HTMLElement, ExamNavigatorProps>(function ExamNavigator(
  {
    items,
    value: valueProp,
    defaultValue,
    onValueChange,
    onFlagChange,
    linear = false,
    layout = "grid",
    summary = true,
    size = "md",
    labels,
    ...props
  },
  ref,
) {
  const id = useId();
  const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: ExamNavigatorLabels = { ...english, ...Object.fromEntries(given) };
  const [value, setValue] = useControllableState<string>({
    value: valueProp,
    defaultValue: defaultValue ?? items[0]?.id ?? "",
    onValueChange,
  });
  const at = items.findIndex((item) => item.id === value);
  const isThere = at >= 0;
  const go = (next: string | undefined) => {
    if (next !== undefined && next !== value) setValue(next);
  };

  const row = useRef<HTMLDivElement>(null);
  const isStill = useReducedMotion();
  const isPlaced = useRef(false);
  useEffect(() => {
    const box = row.current;
    const here = box?.querySelector(`[data-question="${CSS.escape(value)}"]`);
    if (layout !== "row" || !isThere || !box || !here) return;
    const [outer, inner] = [box.getBoundingClientRect(), here.getBoundingClientRect()];
    // Only this row, never the page. The distance has the right sign in both directions of writing.
    const left = inner.left + inner.width / 2 - (outer.left + outer.width / 2);
    box.scrollBy?.({ left, behavior: isPlaced.current && !isStill ? "smooth" : "instant" });
    isPlaced.current = true;
  }, [layout, value, isThere, isStill]);

  /** Where "open" or "marked" leads: the focus stays on them, so it is said. */
  const led = useRef<string | null>(null);
  const { announce, region } = useAnnounce();
  const labelOf = (item: ExamNavigatorItem, index: number) => item.label ?? String(index + 1);
  const nameOf = (item: ExamNavigatorItem, index: number) =>
    [
      words.question(labelOf(item, index)),
      item.status === "answered" ? words.answered : words.open,
      item.flagged && words.flagged,
    ]
      .filter(Boolean)
      .join(", ");
  const current = items[at];
  const name = current ? nameOf(current, at) : "";
  useEffect(() => {
    if (led.current === value) announce(name);
    led.current = null;
  }, [value, name, announce]);

  const answered = items.filter(({ status }) => status === "answered").length;
  const flagged = items.filter((item) => item.flagged).length;
  /** To the next one after the current, and round to the start. */
  const lead = (fits: (item: ExamNavigatorItem) => boolean) => {
    const next = [...items.slice(at + 1), ...items.slice(0, at + 1)].find(fits)?.id;
    if (next === value) return announce(name);
    led.current = next ?? null;
    go(next);
  };
  const sections: { name: string | undefined; from: number; items: ExamNavigatorItem[] }[] = [];
  items.forEach((item, from) => {
    const last = sections.at(-1);
    if (last && last.name === item.section) last.items.push(item);
    else sections.push({ name: item.section, from, items: [item] });
  });

  const look = cn(
    square,
    size === "sm"
      ? "min-h-(--glowyx-exam-navigator-size,--spacing(8)) min-w-(--glowyx-exam-navigator-size,--spacing(8)) px-1 text-xs pointer-coarse:min-h-11 pointer-coarse:min-w-11"
      : "min-h-(--glowyx-exam-navigator-size,--spacing(10)) min-w-(--glowyx-exam-navigator-size,--spacing(10)) px-1.5 text-sm pointer-coarse:min-h-11 pointer-coarse:min-w-11",
    // A long word in place of a number takes a second line rather than a wider page.
    layout === "grid" ? "max-w-full py-1 wrap-anywhere" : "whitespace-nowrap",
  );
  const question = (item: ExamNavigatorItem, index: number) => {
    const isCurrent = index === at;
    const label = labelOf(item, index);
    const name = nameOf(item, index);
    const shared = {
      "data-slot": "exam-navigator-question",
      "data-question": item.id,
      "data-answered": item.status === "answered" ? "" : undefined,
      "data-flagged": item.flagged ? "" : undefined,
    };
    return (
      <li key={item.id} data-slot="exam-navigator-item" className="flex max-w-full">
        {linear && index !== at && index !== at + 1 ? (
          <span {...shared} className={cn(look, "text-muted-foreground")}>
            <span aria-hidden="true">{label}</span>
            <span data-slot="exam-navigator-name" className="sr-only">
              {name}
            </span>
          </span>
        ) : (
          <button
            type="button"
            {...shared}
            aria-label={name}
            aria-current={isCurrent ? "true" : undefined}
            onClick={() => go(item.id)}
            className={cn(
              look,
              "cursor-(--glowyx-cursor-action,pointer) transition-[background-color,border-color,box-shadow] duration-150 hover:border-primary hover:bg-muted data-answered:hover:bg-primary/20 motion-reduce:transition-none",
              "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
              "aria-current:border-2 aria-current:border-primary aria-current:font-bold forced-colors:aria-current:border-[Highlight]",
            )}
          >
            {label}
          </button>
        )}
      </li>
    );
  };

  const swatch = "size-3 rounded-[3px] data-answered:before:hidden";
  const link = "h-auto min-h-6 gap-1.5 px-0 py-0 text-foreground underline-offset-4";
  return usePart(
    "nav",
    "exam-navigator",
    "flex w-full min-w-0 flex-col gap-3 text-foreground",
    {
      "aria-label": words.name,
      ...props,
      children: (
        <>
          {region}
          <div
            ref={row}
            data-slot="exam-navigator-questions"
            className={
              layout === "row"
                ? // Room for the focus ring, which the box would cut off.
                  "-m-1.5 flex gap-5 overflow-x-auto p-1.5 [scrollbar-width:thin]"
                : "flex flex-col gap-4"
            }
          >
            {sections.map(({ name, from, items: some }) => (
              <div key={from} data-slot="exam-navigator-section" className="flex flex-col gap-1.5">
                {name !== undefined && (
                  <span
                    id={`${id}-${from}`}
                    data-slot="exam-navigator-heading"
                    className={cn(
                      "text-muted-foreground text-xs",
                      layout === "row" ? "whitespace-nowrap" : "wrap-anywhere",
                    )}
                  >
                    {name}
                  </span>
                )}
                <ol
                  // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
                  role="list"
                  aria-labelledby={name === undefined ? undefined : `${id}-${from}`}
                  data-slot="exam-navigator-list"
                  className={cn(
                    "m-0 flex list-none gap-(--glowyx-exam-navigator-gap,--spacing(1.5)) p-0 pointer-coarse:gap-2",
                    layout === "grid" && "flex-wrap",
                  )}
                >
                  {some.map((item, index) => question(item, from + index))}
                </ol>
              </div>
            ))}
          </div>
          {summary && (
            <div
              data-slot="exam-navigator-summary"
              className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs tabular-nums"
            >
              <span data-slot="exam-navigator-count">{words.count(answered, items.length)}</span>
              {[
                {
                  name: "open",
                  count: items.length - answered,
                  text: words.toOpen,
                  fits: (item: ExamNavigatorItem) => item.status !== "answered",
                },
                {
                  name: "flagged",
                  count: flagged,
                  text: words.toFlagged,
                  fits: (item: ExamNavigatorItem) => Boolean(item.flagged),
                },
              ].map(({ name, count, text, fits }) => {
                if (count === 0) return null;
                const content = (
                  <>
                    <span
                      aria-hidden="true"
                      data-slot="exam-navigator-swatch"
                      data-flagged={name === "flagged" ? "" : undefined}
                      className={cn(square, swatch)}
                    />
                    {text(count)}
                  </>
                );
                return linear ? (
                  <span
                    key={name}
                    data-slot="exam-navigator-sum"
                    className="flex items-center gap-1.5"
                  >
                    {content}
                  </span>
                ) : (
                  <Button
                    key={name}
                    variant="link"
                    size="sm"
                    className={cn(link, "text-xs")}
                    onClick={() => lead(fits)}
                  >
                    {content}
                  </Button>
                );
              })}
            </div>
          )}
          {linear && (
            <p data-slot="exam-navigator-linear" className="m-0 text-muted-foreground text-xs">
              {words.linear}
            </p>
          )}
          {onFlagChange && current && (
            <Toggle
              variant="outline"
              size="sm"
              className="self-start"
              pressed={Boolean(current.flagged)}
              onPressedChange={(pressed) => onFlagChange(current.id, pressed)}
            >
              <FlagIcon aria-hidden="true" data-slot="exam-navigator-flag" />
              {words.flag}
            </Toggle>
          )}
        </>
      ),
    },
    ref,
    { "data-layout": layout, "data-size": size },
  );
});
