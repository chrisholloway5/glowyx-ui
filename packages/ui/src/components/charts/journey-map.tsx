"use client";

import { cn } from "cn";
import { AngryIcon, FrownIcon, LaughIcon, MehIcon, SmileIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useJourneyMapPaper } from "../../hooks/use-journey-map-paper.js";
import type { PartProps } from "../../hooks/use-part.js";
import { round } from "../../lib/chart-utils.js";
import { type JourneyMapMoodPoint, moodSegments, placeMoods } from "../../lib/journey-map-mood.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";

export interface JourneyMapStage {
  id: string;
  label: string;
  /** A second, smaller line, such as how long it takes. */
  detail?: string | undefined;
}

export interface JourneyMapLane {
  id: string;
  /** What the lane is about: "Does", "Thinks", "Problems", "Ideas". */
  label: string;
  /** By the stages' ids: a text, or a list of them. A stage without any stays empty. */
  cells: Readonly<Record<string, string | readonly string[]>>;
  /** Marks the lane with a bar and a faint tint. Default "default". */
  tone?: "default" | "success" | "warning" | "error" | undefined;
}

export interface JourneyMapMood {
  /** The name of its lane. Default "Feels". */
  label?: string | undefined;
  /** One or several for each stage, in their order. A stage without one breaks the line. */
  points: readonly JourneyMapMoodPoint[];
  /** The id of the lane it stands below. Default above all lanes. */
  after?: string | undefined;
}

/** From the worst to the best. */
export type JourneyMapMoodLabels = readonly [string, string, string, string, string];

export interface JourneyMapOwnProps
  extends Pick<
    ChartFigureProps,
    "label" | "description" | "showLabel" | "emptyLabel" | "loading" | "loadingLabel"
  > {
  /** The columns, from the first contact on. */
  stages: readonly JourneyMapStage[];
  /** The rows. One that says nothing at any stage is left out. */
  lanes: readonly JourneyMapLane[];
  /** How it feels on the way, as a line. */
  mood?: JourneyMapMood | undefined;
  /** Default "Very bad", "Bad", "Neutral", "Good" and "Very good". */
  moodLabels?: JourneyMapMoodLabels | undefined;
  /** A table; the stages below each other; or these under 40rem and the table above. Default "auto". */
  layout?: "auto" | "table" | "stages" | undefined;
  /** Who it is about, in the corner of the table: a name, or a picture with one. */
  headTitle?: ReactNode | undefined;
  /** The picked stage, by its id. With it, `defaultValue` or `onValueChange` the stages' names are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** The id that was picked, and null when the picked one is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The text, the room around it and the height of the line. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** The headings of the stages when they stand below each other. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type JourneyMapProps = JourneyMapOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "journey-map";
const words = ["Very bad", "Bad", "Neutral", "Good", "Very good"] as const;
const faces = [AngryIcon, FrownIcon, MehIcon, SmileIcon, LaughIcon] as const;
const rootClasses = { sm: "text-xs", md: "text-sm", lg: "text-base" } as const;
const plots = {
  sm: "h-(--glowyx-journey-map-mood-height,--spacing(16))",
  md: "h-(--glowyx-journey-map-mood-height,--spacing(24))",
  lg: "h-(--glowyx-journey-map-mood-height,--spacing(32))",
} as const;
const cells = { sm: "px-2 py-2", md: "px-3 py-3", lg: "px-4 py-4" } as const;
/** In rem: the lanes' names, and the least a stage takes. */
const widths = { sm: [6.5, 9], md: [8, 11], lg: [10, 13] } as const;
/** So many stages stand side by side on paper. */
const ON_PAPER = 4;

const band =
  "bg-muted [print-color-adjust:exact] group-data-selected/stage:bg-[color-mix(in_oklab,--theme(--color-primary)_22%,--theme(--color-card))]";

/** A lane, or the mood's, which has no cells. */
type Row = Omit<JourneyMapLane, "cells"> & Partial<Pick<JourneyMapLane, "cells">>;

const toneOf = (value: number) =>
  toneRing[value > 0 ? "success" : value < 0 ? "warning" : "default"];
const textsOf = (cell: string | readonly string[] | undefined) =>
  (typeof cell === "string" ? [cell] : (cell ?? [])).filter((text) => text.trim() !== "");

/** One text as it is, and several as a list. */
function Entries({ items }: { items: readonly ReactNode[] }) {
  if (items.length < 2) return items[0] ?? null;
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
      role="list"
      data-slot={`${slot}-list`}
      className="flex list-none flex-col gap-2"
    >
      {items.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: an entry is its place, and two may say the same
        <li key={i} data-slot={`${slot}-entry`}>
          {item}
        </li>
      ))}
    </ul>
  );
}

/** What someone does, thinks and feels on the way through a service: a table of stages with a line of their mood. */
export const JourneyMap = forwardRef<HTMLElement, JourneyMapProps>(function JourneyMap(
  {
    stages,
    lanes,
    mood,
    moodLabels = words,
    layout = "auto",
    headTitle,
    value,
    defaultValue,
    onValueChange,
    size = "md",
    headingLevel = 3,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const paper = useJourneyMapPaper();
  const isPicked = (id: string) => (id === picked ? "" : undefined);

  const moods = placeMoods(
    stages.map(({ id }) => id),
    mood?.points ?? [],
  );
  const rows: Row[] = lanes.filter(({ cells }) =>
    stages.some(({ id }) => textsOf(cells[id]).length > 0),
  );
  if (moods.some((points) => points.length > 0)) {
    // Below the lane it names, or below the last one before that when it is left out.
    const above: Row[] = lanes.slice(0, lanes.findIndex(({ id }) => id === mood?.after) + 1);
    const place = rows.filter((row) => above.includes(row)).length;
    rows.splice(place, 0, { id: "", label: mood?.label ?? "Feels" });
  }
  const keyOf = ({ id, cells }: Row) => `${cells ? "lane" : "mood"} ${id}`;

  const moodWords = (stage: number) =>
    (moods[stage] ?? []).map(({ value, word, note, at }) => {
      const Face = faces[word] as (typeof faces)[number];
      return (
        <span key={at} data-slot={`${slot}-feeling`} className="flex min-w-0 items-start gap-1.5">
          <Face
            aria-hidden="true"
            data-slot={`${slot}-face`}
            className={cn(
              "mt-[calc((1lh-1rem)/2)] size-4 shrink-0 text-(--glowyx-tone) forced-colors:text-[CanvasText]",
              toneOf(value),
            )}
          />
          <span data-slot={`${slot}-words`} className="relative min-w-0">
            <span data-slot={`${slot}-word`} className="font-medium">
              {moodLabels[word]}
            </span>
            {note ? (
              <>
                <span data-slot={`${slot}-colon`} className="sr-only">
                  {": "}
                </span>
                <span data-slot={`${slot}-note`} className="block text-muted-foreground">
                  {note}
                </span>
              </>
            ) : null}
          </span>
        </span>
      );
    });

  /** The name of a stage, as a button when stages can be picked. */
  const head = ({ id, label, detail }: JourneyMapStage, classes: string) => {
    const text = (
      <>
        <span data-slot={`${slot}-stage-label`} className="font-medium text-foreground">
          {label}
        </span>
        {detail ? (
          <span
            data-slot={`${slot}-stage-detail`}
            className="block font-normal text-[0.9em] text-muted-foreground"
          >
            {detail}
          </span>
        ) : null}
      </>
    );
    const look = cn("wrap-break-word relative block w-full text-start", classes);
    return picks ? (
      <button
        type="button"
        data-slot={`${slot}-stage-button`}
        aria-pressed={id === picked}
        className={cn(
          look,
          "cursor-(--glowyx-cursor-action,pointer) rounded-md underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
        )}
        onClick={() => setPicked(id === picked ? null : id)}
      >
        {text}
      </button>
    ) : (
      <span data-slot={`${slot}-stage-text`} className={look}>
        {text}
      </span>
    );
  };

  const [nameWidth, stageWidth] = widths[size];
  const lines =
    "forced-colors:data-selected:border-x-2 forced-colors:data-selected:border-x-[Highlight]!";
  const tint = cn("data-selected:bg-primary/8", lines);
  const table = (from: number, to: number) => {
    const shown = stages.slice(from, to).map((stage, i) => ({ stage, place: from + i }));
    return (
      <Table
        key={from}
        aria-label={props.label}
        size={size}
        // The edge of a pinned cell reaches a pixel below the table, and the box would scroll by that.
        containerClassName="overflow-y-hidden"
        className={cn("wrap-break-word table-fixed print:min-w-0!", rootClasses[size])}
        style={{
          minWidth: `${nameWidth + stageWidth * shown.length}rem`,
          // On the last sheet the columns are as wide as on the others.
          ...(paper && from > 0
            ? {
                width: `calc(${nameWidth}rem + (100% - ${nameWidth}rem) * ${shown.length / ON_PAPER})`,
              }
            : {}),
        }}
      >
        <colgroup>
          <col style={{ width: `${nameWidth}rem` }} />
          <col span={shown.length} />
        </colgroup>
        <TableHeader>
          <TableRow className="border-b-0">
            <TableCell pin="start" className="align-bottom font-medium">
              {headTitle}
            </TableCell>
            {shown.map(({ stage, place }) => (
              <TableHead
                key={stage.id}
                scope="col"
                data-selected={isPicked(stage.id)}
                className={cn("group/stage relative h-auto whitespace-normal p-0 align-top", lines)}
              >
                {/* Its point goes a little way into the next one's notch. */}
                <span
                  data-slot={`${slot}-band`}
                  aria-hidden="true"
                  className={cn(
                    band,
                    "absolute inset-0 rtl:-scale-x-100 forced-colors:hidden",
                    place < from + shown.length - 1 && "-end-1.5",
                    "[clip-path:polygon(0_0,calc(100%-0.625rem)_0,100%_50%,calc(100%-0.625rem)_100%,0_100%,var(--glowyx-journey-map-notch,0.625rem)_50%)]",
                    place === 0 && "rounded-s-md [--glowyx-journey-map-notch:0]",
                  )}
                />
                {head(stage, cn(cells[size], place > 0 && "ps-5"))}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={keyOf(row)} tone={row.tone} className="break-inside-avoid">
              <TableHead
                scope="row"
                pin="start"
                className={cn("h-auto whitespace-normal align-top text-foreground", cells[size])}
              >
                {row.label}
              </TableHead>
              {shown.map(({ stage, place }) => (
                <TableCell
                  key={stage.id}
                  data-selected={isPicked(stage.id)}
                  className={cn("align-top", row.cells ? cells[size] : "p-0", tint)}
                >
                  {!row.cells ? (
                    <>
                      <div
                        data-slot={`${slot}-plot`}
                        aria-hidden="true"
                        className={cn("relative", plots[size])}
                      >
                        <span
                          data-slot={`${slot}-middle`}
                          className="absolute inset-x-0 top-1/2 border-border border-t border-dashed"
                        />
                        {/* Each cell draws its own piece of one line, half a pixel over its edges. */}
                        <svg
                          aria-hidden="true"
                          data-slot={`${slot}-line`}
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="absolute inset-0 size-full overflow-visible fill-none stroke-2 stroke-primary [clip-path:inset(0_-0.5px)] rtl:-scale-x-100 forced-colors:stroke-[CanvasText]"
                        >
                          {moodSegments(moods, place).map((d) => (
                            <path key={d} d={d} vectorEffect="non-scaling-stroke" />
                          ))}
                        </svg>
                        {(moods[place] ?? []).map(({ at, value, y }) => (
                          <span
                            key={at}
                            data-slot={`${slot}-point`}
                            className={cn(
                              "absolute -ms-1.5 size-3 -translate-y-1/2 rounded-full border-2 border-card bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:border-[Canvas] forced-colors:bg-[CanvasText]",
                              toneOf(value),
                            )}
                            style={{
                              insetInlineStart: `${round((at - place) * 100)}%`,
                              top: `${round(y)}%`,
                            }}
                          />
                        ))}
                      </div>
                      <div data-slot={`${slot}-mood`} className={cn(cells[size], "pt-0")}>
                        <Entries items={moodWords(place)} />
                      </div>
                    </>
                  ) : (
                    <Entries items={textsOf(row.cells[stage.id])} />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  const Heading = `h${headingLevel}` as "h3";
  const sections = (
    <>
      {headTitle ? (
        <div data-slot={`${slot}-title`} className="wrap-break-word font-medium">
          {headTitle}
        </div>
      ) : null}
      {stages.map((stage, place) => (
        <section
          key={stage.id}
          data-slot={`${slot}-stage`}
          data-selected={isPicked(stage.id)}
          className="group/stage wrap-break-word min-w-0 rounded-(--glowyx-journey-map-radius,--theme(--radius-lg)) border border-border data-selected:border-primary data-selected:bg-primary/8 forced-colors:data-selected:border-[Highlight]"
        >
          <Heading
            data-slot={`${slot}-heading`}
            className={cn(
              "rounded-t-[calc(var(--glowyx-journey-map-radius,var(--radius))-1px)]",
              band,
            )}
          >
            {head(stage, cells[size])}
          </Heading>
          <dl data-slot={`${slot}-lanes`} className={cn("flex flex-col gap-3", cells[size])}>
            {rows.map((row) => {
              const items = row.cells ? textsOf(row.cells[stage.id]) : moodWords(place);
              const { tone = "default" } = row;
              return items.length > 0 ? (
                <div
                  key={keyOf(row)}
                  data-slot={`${slot}-lane`}
                  data-tone={tone}
                  className={cn(
                    "flex min-w-0 flex-col gap-1",
                    tone !== "default" && [
                      toneRing[tone],
                      "border-(--glowyx-tone) border-s-3 ps-2.5",
                    ],
                  )}
                >
                  <dt
                    data-slot={`${slot}-lane-label`}
                    className="font-medium text-muted-foreground"
                  >
                    {row.label}
                  </dt>
                  <dd data-slot={`${slot}-lane-texts`}>
                    <Entries items={items} />
                  </dd>
                </div>
              ) : null;
            })}
          </dl>
        </section>
      ))}
    </>
  );

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={rootClasses[size]}
      summary={false}
      empty={stages.length === 0}
    >
      {/* Both are in the page, and the figure's own width shows one of them: a server knows no width. */}
      {layout === "stages" ? null : (
        <div
          data-slot={`${slot}-table`}
          className={cn("flex min-w-0 flex-col gap-6", layout === "auto" && "@max-[40rem]:hidden")}
        >
          {paper
            ? stages.map((_, i) => (i % ON_PAPER === 0 ? table(i, i + ON_PAPER) : null))
            : table(0, stages.length)}
        </div>
      )}
      {layout === "table" ? null : (
        <div
          data-slot={`${slot}-stages`}
          className={cn(
            "flex min-w-0 flex-col gap-(--glowyx-journey-map-gap,--spacing(3))",
            layout === "auto" && "@min-[40rem]:hidden",
          )}
        >
          {sections}
        </div>
      )}
    </ChartFigure>
  );
});
