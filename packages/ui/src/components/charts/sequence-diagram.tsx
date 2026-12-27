"use client";

import { cn } from "cn";
import { DatabaseIcon, ServerIcon, UserIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { PartProps } from "../../hooks/use-part.js";
import {
  type SequenceActor,
  type SequenceBar,
  type SequenceDiagramText,
  type SequenceLayout,
  type SequenceRow,
  type SequenceStep,
  sequenceRows,
  sequenceWords,
} from "../../lib/sequence-diagram-rows.js";
import { ScrollBox } from "../ui/scroll-box.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { Arrow, columns, LifeLines, placed, placeOf } from "./sequence-diagram-lines.js";

export interface SequenceDiagramOwnProps
  extends Pick<
    ChartFigureProps,
    "label" | "description" | "showLabel" | "emptyLabel" | "loading" | "loadingLabel"
  > {
  /** Who takes part, from the start to the end of the page. */
  actors: readonly SequenceActor[];
  /** What happens, in order. */
  steps: readonly SequenceStep[];
  /** Numbers the messages. Default true. */
  numbers?: boolean | undefined;
  /** Draws a bar on the line of an actor while it works on a call. Default true. */
  activations?: boolean | undefined;
  /** Writes the texts in the font for code. Default false. */
  code?: boolean | undefined;
  /** "auto" is a list where the figure is narrower than 32rem. "columns" scrolls sideways there. Default "auto". */
  layout?: "auto" | "columns" | "list" | undefined;
  /** The number of the message that is lit, from 1: for a walk through them. Null, 0 or one too many is none. */
  active?: number | null | undefined;
  defaultActive?: number | null | undefined;
  /** Called with the number of a message that was pressed. With it each message is a button. */
  onActiveChange?: ((active: number) => void) | undefined;
  /** The size of the texts: 12 or 14px. Default "md". */
  size?: "sm" | "md" | undefined;
  /** The words the diagram writes itself, for another language. */
  text?: Partial<SequenceDiagramText> | undefined;
}

export type SequenceDiagramProps = SequenceDiagramOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const icons = { person: UserIcon, system: ServerIcon, store: DatabaseIcon } as const;

interface Look {
  layout: SequenceLayout;
  text: SequenceDiagramText;
  numbers: boolean;
  code: boolean;
  active: number | null;
  onPress: ((number: number) => void) | undefined;
}

const muted = "text-muted-foreground";
/** What comes into view, by the focus or because it is lit, stays clear of the heads at the top. */
const clear =
  "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+4.5rem)]";

function Message({ row, look }: { row: Extract<SequenceRow, { type: "message" }>; look: Look }) {
  const { step, from, to, gap, number, bars } = row;
  const { text, numbers, code, active, onPress } = look;
  const nameOf = (i: number) => look.layout.actors[i]?.label ?? "";
  const kind = step.kind ?? "call";
  const self = from === to;
  const lit = active === number;
  const faded = active !== null && !lit;
  const who = self ? text.self(nameOf(from)) : text[kind](nameOf(from), nameOf(to));
  const content: ReactNode = (
    <>
      <span data-slot="sequence-diagram-who" className="font-medium @[32rem]/steps:sr-only">
        {who}
      </span>{" "}
      <span data-slot="sequence-diagram-text" className={cn(code && "font-mono text-[0.93em]")}>
        {step.text}
      </span>
    </>
  );
  return (
    <li
      data-slot="sequence-diagram-message"
      data-kind={kind}
      data-active={lit ? "" : undefined}
      aria-current={lit ? "step" : undefined}
      className={cn(
        "relative min-w-0 scroll-mb-4 @[32rem]/steps:grid-rows-[auto_0.75rem]",
        clear,
        columns,
      )}
    >
      <LifeLines actors={look.layout.actors} bars={bars} />
      <div
        data-slot="sequence-diagram-content"
        className={cn(
          "flex min-w-0 gap-2 @[32rem]/steps:row-start-1 @[32rem]/steps:pt-1.5 @[32rem]/steps:pb-1",
          placed,
          self
            ? "@[32rem]/steps:min-h-8 @[32rem]/steps:items-end @[32rem]/steps:ps-10 @[32rem]/steps:pb-0"
            : "@[32rem]/steps:justify-center @[32rem]/steps:px-3 @[32rem]/steps:text-center",
          lit && "text-primary forced-colors:underline",
          faded && muted,
        )}
        style={placeOf(gap, gap)}
      >
        {numbers ? (
          <span
            data-slot="sequence-diagram-number"
            className={cn(
              "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) border px-1 text-[0.6875rem] tabular-nums [print-color-adjust:exact]",
              lit
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {number}
          </span>
        ) : null}
        <div data-slot="sequence-diagram-words" className="wrap-anywhere min-w-0">
          {onPress ? (
            <button
              type="button"
              data-slot="sequence-diagram-button"
              onClick={() => onPress(number)}
              className={cn(
                "wrap-anywhere -my-0.5 min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring @[32rem]/steps:text-center",
                clear,
              )}
            >
              {content}
            </button>
          ) : (
            content
          )}
          {/* The spaces are for who hears the parts one after the other. */}
          {step.note ? " " : null}
          {step.note ? (
            <span
              data-slot="sequence-diagram-remark"
              className="block text-[0.86em] text-muted-foreground"
            >
              {step.note}
            </span>
          ) : null}
        </div>
      </div>
      <Arrow
        from={from}
        to={to}
        kind={kind}
        bars={bars}
        className={
          lit ? "text-primary" : faded ? "text-muted-foreground/50" : "text-muted-foreground"
        }
      />
    </li>
  );
}

function Note({ row, look }: { row: Extract<SequenceRow, { type: "note" }>; look: Look }) {
  const { step, from, to, depth, names, bars } = row;
  // Within the frames of the groups it is in.
  const half = Math.max(0.5, look.layout.head / 2 - depth * 0.65);
  return (
    <li
      data-slot="sequence-diagram-note"
      className={cn("relative min-w-0 @[32rem]/steps:grid-rows-[auto_0.75rem]", columns)}
      style={
        {
          "--glowyx-sequence-diagram-out": `-${half}rem`,
          "--glowyx-sequence-diagram-wide": from === to ? `${2 * half}rem` : "auto",
        } as CSSProperties
      }
    >
      <LifeLines actors={look.layout.actors} bars={bars} />
      <p
        data-slot="sequence-diagram-note-text"
        className={cn(
          "wrap-anywhere relative min-w-0 rounded-(--glowyx-sequence-diagram-radius,--theme(--radius-md)) border border-info/35 bg-[color-mix(in_oklab,var(--info)_10%,var(--card))] px-2.5 py-1.5 text-[0.93em] text-card-foreground [print-color-adjust:exact] @[32rem]/steps:row-start-1 @[32rem]/steps:mt-2 @[32rem]/steps:ms-(--glowyx-sequence-diagram-out) @[32rem]/steps:w-(--glowyx-sequence-diagram-wide) @[32rem]/steps:text-center",
          placed,
          from !== to && "@[32rem]/steps:me-(--glowyx-sequence-diagram-out)",
        )}
        style={placeOf(from, to)}
      >
        <span data-slot="sequence-diagram-who" className="font-medium @[32rem]/steps:sr-only">
          {look.text.note(names)}
        </span>{" "}
        {step.note}
      </p>
    </li>
  );
}

function Group({ row, look }: { row: Extract<SequenceRow, { type: "group" }>; look: Look }) {
  const { step, from, to, depth, rows, otherwise, bars, end } = row;
  const { text, layout } = look;
  // Each group stands a little within the one around it. One that ends beside the last life line ends at the edge.
  const out = `${Math.max(0.5, layout.head / 2 - 0.25 - Math.min(depth, 3) * 0.6)}rem`;
  const edge = {
    ...placeOf(from, to),
    marginInlineStart: `-${out}`,
    marginInlineEnd: to < layout.actors.length ? `-${out}` : `${depth * 0.6}rem`,
  };
  const heading = (
    word: string,
    label: string | undefined,
    on: readonly SequenceBar[],
    divided?: boolean,
  ) => (
    <div data-slot="sequence-diagram-group-head" className={cn("relative", columns)}>
      <LifeLines actors={look.layout.actors} bars={on} />
      <p
        data-slot="sequence-diagram-group-label"
        className={cn(
          "wrap-anywhere relative min-w-0 text-[0.93em] @[32rem]/steps:row-start-1 @[32rem]/steps:mt-2 @[32rem]/steps:mb-1 @[32rem]/steps:ms-(--glowyx-sequence-diagram-out) @[32rem]/steps:w-fit @[32rem]/steps:rounded-ee-(--glowyx-sequence-diagram-radius,--theme(--radius-md)) @[32rem]/steps:border @[32rem]/steps:border-border @[32rem]/steps:bg-muted @[32rem]/steps:px-2 @[32rem]/steps:py-0.5 [print-color-adjust:exact]",
          placed,
          !divided &&
            "@[32rem]/steps:rounded-ss-(--glowyx-sequence-diagram-radius,--theme(--radius-md))",
        )}
        style={
          { ...placeOf(from, to), "--glowyx-sequence-diagram-out": `-${out}` } as CSSProperties
        }
      >
        <span data-slot="sequence-diagram-group-kind" className="font-semibold">
          {word}
        </span>
        {label ? (
          <span data-slot="sequence-diagram-group-text" className={muted}>
            {` ${label}`}
          </span>
        ) : null}
      </p>
    </div>
  );
  return (
    <li
      data-slot="sequence-diagram-group"
      data-group={step.group}
      className="relative flex min-w-0 flex-col gap-2 rounded-(--glowyx-sequence-diagram-radius,--theme(--radius-md)) border border-border p-3 @[32rem]/steps:block @[32rem]/steps:border-0 @[32rem]/steps:p-0"
    >
      <div
        data-slot="sequence-diagram-frame"
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-x-0 top-2 bottom-1 hidden", columns)}
      >
        <span
          data-slot="sequence-diagram-frame-line"
          className={cn(
            "rounded-(--glowyx-sequence-diagram-radius,--theme(--radius-md)) border border-input",
            placed,
          )}
          style={edge}
        />
      </div>
      {heading(text[step.group], step.label, bars)}
      <Rows rows={rows} look={look} />
      {otherwise ? (
        <>
          <div
            data-slot="sequence-diagram-divider"
            aria-hidden="true"
            className={cn("relative hidden", columns)}
          >
            <span
              data-slot="sequence-diagram-divider-line"
              className={cn("translate-y-2 border-input border-t border-dashed", placed)}
              style={edge}
            />
          </div>
          {heading(text.else, step.elseLabel, otherwise.bars, true)}
          <Rows rows={otherwise.rows} look={look} />
        </>
      ) : null}
      <div
        data-slot="sequence-diagram-group-end"
        aria-hidden="true"
        className={cn("hidden h-4", columns)}
      >
        <LifeLines actors={look.layout.actors} bars={end.bars} />
      </div>
    </li>
  );
}

function Rows({ rows, look }: { rows: readonly SequenceRow[]; look: Look }) {
  return (
    <ol
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
      role="list"
      data-slot="sequence-diagram-steps"
      className="flex min-w-0 list-none flex-col gap-(--glowyx-sequence-diagram-gap,--spacing(3)) @[32rem]/steps:gap-0"
    >
      {rows.map((row, i) => {
        const Part = { message: Message, note: Note, group: Group }[row.type] as (props: {
          row: SequenceRow;
          look: Look;
        }) => ReactNode;
        // biome-ignore lint/suspicious/noArrayIndexKey: a step is its place in the order
        return <Part key={i} row={row} look={look} />;
      })}
    </ol>
  );
}

/** Who sends what to whom, in order: messages between the life lines of actors, and a numbered list on a phone. */
export const SequenceDiagram = forwardRef<HTMLElement, SequenceDiagramProps>(
  function SequenceDiagram(
    {
      actors,
      steps,
      numbers = true,
      activations = true,
      code = false,
      layout = "auto",
      active: givenActive,
      defaultActive = null,
      onActiveChange,
      size = "md",
      text: givenText,
      ...props
    },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const [asked, setActive] = useOwnState<number | null>(
      givenActive,
      defaultActive,
      onActiveChange as (next: number | null) => void,
    );
    const { announce, region } = useAnnounce({ delay: 150 });
    const plan = sequenceRows(actors, steps, { code, activations });
    // Before the first message and past the last one none is lit, and none fades.
    const active = asked !== null && asked >= 1 && asked <= plan.count ? asked : null;
    const body = useRef<HTMLDivElement>(null);

    const before = useRef(active);
    useEffect(() => {
      if (before.current === active) return;
      before.current = active;
      const lit = body.current?.querySelector<HTMLElement>("[data-active]");
      const said = ["number", "words"].map(
        (part) => lit?.querySelector(`[data-slot=sequence-diagram-${part}]`)?.textContent,
      );
      announce(said.filter(Boolean).join(". "));
      // Not every environment can scroll (jsdom, for one).
      lit?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }, [active, announce]);

    const look: Look = {
      layout: plan,
      text: { ...sequenceWords, ...givenText },
      numbers,
      code,
      active,
      onPress: onActiveChange && setActive,
    };
    const inner = (
      <div
        data-slot="sequence-diagram-place"
        className={cn(
          "min-w-0",
          layout !== "list" && "@container/steps",
          layout === "columns" && "min-w-128",
        )}
      >
        <div
          ref={body}
          data-slot="sequence-diagram-body"
          className={cn(
            "flex max-w-(--glowyx-sequence-diagram-most) flex-col @[32rem]/steps:min-w-(--glowyx-sequence-diagram-least)",
            size === "sm" ? "text-xs" : "text-sm",
          )}
          style={
            {
              "--glowyx-sequence-diagram-columns": plan.columns,
              "--glowyx-sequence-diagram-least": `${plan.least}rem`,
              "--glowyx-sequence-diagram-most": `max(32rem,${plan.most}rem)`,
            } as CSSProperties
          }
        >
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
            role="list"
            data-slot="sequence-diagram-actors"
            className={cn(
              "top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-1 hidden list-none pb-1 [position:sticky]",
              columns,
            )}
          >
            {plan.actors.map(({ id, label, kind }, i) => {
              const Icon = kind && icons[kind];
              return (
                <li
                  key={id}
                  data-slot="sequence-diagram-actor"
                  className="wrap-anywhere row-start-1 flex min-h-9 items-center justify-center gap-1.5 rounded-(--glowyx-sequence-diagram-radius,--theme(--radius-md)) border border-border bg-card px-2 py-1.5 text-center font-medium text-card-foreground leading-tight shadow-xs [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
                  style={{
                    gridColumnStart: i + 2,
                    width: `${plan.head}rem`,
                    marginInlineStart: `-${plan.head / 2}rem`,
                  }}
                >
                  {Icon ? <Icon aria-hidden="true" /> : null}
                  <span data-slot="sequence-diagram-actor-name" className="min-w-0">
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
          <Rows rows={plan.rows} look={look} />
        </div>
      </div>
    );

    return (
      <ChartFigure
        {...props}
        ref={ref}
        slot="sequence-diagram"
        empty={steps.length === 0}
        data-layout={layout}
        data-size={size}
      >
        {/* Only where it may have to scroll: a box that scrolls sideways would hold the heads back from the page's edge. */}
        {layout === "columns" || (layout === "auto" && plan.least > 32) ? (
          <ScrollBox label={props.label}>{inner}</ScrollBox>
        ) : (
          inner
        )}
        {region}
      </ChartFigure>
    );
  },
);
