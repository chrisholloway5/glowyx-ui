"use client";

import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { localeOf } from "../../lib/date-utils.js";
import {
  endsOf,
  findSize,
  fromCm,
  inchesOf,
  readLength,
  type SizeGuideAnswer,
  type SizeGuideSize,
  type SizeGuideUnit,
  splitInches,
  toCm,
  writeInches,
} from "../../lib/size-guide-measures.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "./input-group.js";
import {
  SegmentedControl,
  SegmentedControlItem,
  type SegmentedControlProps,
} from "./segmented-control.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  type TableProps,
  TableRow,
} from "./table.js";

export type {
  SizeGuideAnswer,
  SizeGuideMatch,
  SizeGuideRange,
  SizeGuideSize,
  SizeGuideUnit,
} from "../../lib/size-guide-measures.js";

export interface SizeGuideMeasure {
  /** Its key in the `measures` of each size. */
  id: string;
  /** What people call it, such as "Chest". */
  label: string;
  /** How to measure it. SizeGuideFinder shows it below the field. */
  help?: ReactNode | undefined;
}

/** How the thing is to fit. */
export type SizeGuideFit = "close" | "regular" | "loose";

/** The words that the guide writes itself. */
export interface SizeGuideLabels {
  /** The head of the first column, where the sizes have one system alone. Default "Size". */
  size: string;
  /** The caption of the table. Default "Measures in centimetres". */
  caption: (units: SizeGuideUnit) => string;
  /** The name of SizeGuideUnits. Default "Unit". */
  unit: string;
  /** The two units, as short as on a label. Default "cm" and "in". */
  units: Readonly<Record<SizeGuideUnit, string>>;
  /** The name of SizeGuideSystems. Default "Size system". */
  system: string;
  /** Beside the size that is chosen. Default "Your size". */
  yours: string;
  /** Beside a size that is sold out. Default "Sold out". */
  soldOut: string;
  /** What a screen reader reads for a cell without a measure. Default "Not given". */
  missing: string;
  /** What a screen reader reads for from and to. Default "37 to 39". */
  range: (from: string, to: string) => string;
  /** What a screen reader reads for inches with a fraction. Default "37 and a half". */
  inches: (whole: number, eighths: number) => string;
  /** In the finder, before anything is typed. Default "Type a measure to find your size." */
  hint: string;
  /** The message below a field with something else in it. Default "Enter a number, such as 95." */
  unreadable: (example: string) => string;
  /** The finder's answer when all agree. Default "Your size is M.", or "For a loose fit take L." */
  fits: (answer: { size: string; fit: SizeGuideFit }) => string;
  /** Between two sizes. Default "You are between M and L. For a regular fit take L." */
  between: (answer: { smaller: string; larger: string; size: string; fit: SizeGuideFit }) => string;
  /** When measures point to different sizes. Default "Chest M, Waist L. For a regular fit take L." */
  differs: (answer: {
    measures: readonly { label: string; size: string }[];
    size: string;
    fit: SizeGuideFit;
  }) => string;
  /** Outside of the table. Default "Chest is larger than our largest size." */
  outside: (measure: string, side: "below" | "above") => string;
  /** When a measure is the same in several sizes. Default "That is the same in several sizes. Add another measure." */
  unclear: string;
  /** After the answer when that size is sold out. Default "L is sold out." */
  gone: (size: string) => string;
  /** The button that chooses the size found. Default "Choose L". */
  choose: (size: string) => string;
}

const fractions = [
  "",
  "an eighth",
  "a quarter",
  "three eighths",
  "a half",
  "five eighths",
  "three quarters",
  "seven eighths",
];

const english: SizeGuideLabels = {
  size: "Size",
  caption: (units) => `Measures in ${units === "in" ? "inches" : "centimetres"}`,
  unit: "Unit",
  units: { cm: "cm", in: "in" },
  system: "Size system",
  yours: "Your size",
  soldOut: "Sold out",
  missing: "Not given",
  range: (from, to) => `${from} to ${to}`,
  inches: (whole, eighths) =>
    [whole > 0 || eighths === 0 ? whole : "", fractions[eighths]].filter(Boolean).join(" and "),
  hint: "Type a measure to find your size.",
  unreadable: (example) => `Enter a number, such as ${example}.`,
  fits: ({ size, fit }) =>
    fit === "loose" ? `For a loose fit take ${size}.` : `Your size is ${size}.`,
  between: ({ smaller, larger, size, fit }) =>
    `You are between ${smaller} and ${larger}. For a ${fit} fit take ${size}.`,
  differs: ({ measures, size, fit }) =>
    `${measures.map((one) => `${one.label} ${one.size}`).join(", ")}. For a ${fit} fit take ${size}.`,
  outside: (measure, side) =>
    side === "above"
      ? `${measure} is larger than our largest size.`
      : `${measure} is smaller than our smallest size.`,
  unclear: "That is the same in several sizes. Add another measure.",
  gone: (size) => `${size} is sold out.`,
  choose: (size) => `Choose ${size}`,
};

interface Guide {
  sizes: readonly SizeGuideSize[];
  measures: readonly SizeGuideMeasure[];
  unit: "cm" | "mm";
  units: SizeGuideUnit;
  setUnits: (units: SizeGuideUnit) => void;
  systems: readonly string[];
  system: string | undefined;
  setSystem: (system: string) => void;
  value: string | null;
  /** Without it the sizes can't be chosen. */
  choose: ((size: string) => void) | undefined;
  isSoldOut: (size: string) => boolean;
  nameOf: (size: SizeGuideSize) => string;
  density: "comfortable" | "compact";
  locale: Intl.LocalesArgument;
  words: SizeGuideLabels;
}

const GuideContext = createContext<Guide | null>(null);

function useGuide(part: string): Guide {
  const context = useContext(GuideContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside a SizeGuide.`);
  return context;
}

/** Where people measure themselves in inches. */
const inInches = /^(?:GB|LR|MM|US)$/;

export interface SizeGuideOwnProps {
  /** The sizes, the smallest first, with their measures in metric units. */
  sizes: readonly SizeGuideSize[];
  /** The measures, in the order of the columns. */
  measures: readonly SizeGuideMeasure[];
  /** What the measures of the sizes are in. Default `"cm"`. */
  unit?: "cm" | "mm" | undefined;
  /** What people see, when you control it. */
  units?: SizeGuideUnit | undefined;
  /** What people see at first. Default: inches where the locale's region has them, or centimetres. */
  defaultUnits?: SizeGuideUnit | undefined;
  /** Runs when somebody takes the other unit, so that you can remember it. */
  onUnitsChange?: ((units: SizeGuideUnit) => void) | undefined;
  /** The system that leads, when you control it: a key of the sizes' `labels`. */
  system?: string | undefined;
  /** The system that leads at first. Default: the first one. */
  defaultSystem?: string | undefined;
  /** Runs when somebody takes another system. */
  onSystemChange?: ((system: string) => void) | undefined;
  /** The id of the size that is chosen, `null` for none. Its row is marked. */
  value?: string | null | undefined;
  /** The size at the start. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Lets people choose a size here, and runs with its id. */
  onValueChange?: ((size: string) => void) | undefined;
  /** The ids of the sizes that there are. The others are marked as sold out. Default: all. */
  available?: readonly string[] | undefined;
  /** Rows of 40 or 32px. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<SizeGuideLabels> | undefined;
  /** The parts. Default: the switches with the table below them. */
  children?: ReactNode | undefined;
}

export type SizeGuideProps = SizeGuideOwnProps & Omit<PartProps<"div">, keyof SizeGuideOwnProps>;

/** Sizes and what they measure, in centimetres and inches. Nothing that people type here is sent. */
export const SizeGuide = forwardRef<HTMLElement, SizeGuideProps>(function SizeGuide(
  {
    sizes,
    measures,
    unit = "cm",
    units: unitsProp,
    defaultUnits,
    onUnitsChange,
    system: systemProp,
    defaultSystem,
    onSystemChange,
    value: valueProp,
    defaultValue = null,
    onValueChange,
    available,
    density = "comfortable",
    locale: localeProp,
    labels,
    children,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(localeProp);
  const words = useMemo(() => ({ ...english, ...labels }), [labels]);
  // Until somebody takes one it follows the language, which is known only once the page has woken up.
  const [takenUnits, setUnits] = useControllableState<SizeGuideUnit | null>({
    value: unitsProp,
    defaultValue: defaultUnits ?? null,
    onValueChange: (next) => next && onUnitsChange?.(next),
    name: "units",
  });
  const units =
    takenUnits ?? (inInches.test(localeOf(locale).maximize().region ?? "") ? "in" : "cm");
  const systems = useMemo(
    () => [...new Set(sizes.flatMap(({ labels }) => Object.keys(labels)))],
    [sizes],
  );
  const [takenSystem, setSystem] = useControllableState<string | null>({
    value: systemProp,
    defaultValue: defaultSystem ?? null,
    onValueChange: (next) => next && onSystemChange?.(next),
    name: "system",
  });
  const system = systems.find((each) => each === takenSystem) ?? systems[0];
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onValueChange: (next) => next !== null && onValueChange?.(next),
  });
  const canChoose = onValueChange !== undefined;

  const guide = useMemo<Guide>(
    () => ({
      sizes,
      measures,
      unit,
      units,
      setUnits,
      systems,
      system,
      setSystem,
      value,
      choose: canChoose ? setValue : undefined,
      isSoldOut: (size) => available !== undefined && !available.includes(size),
      nameOf: ({ id, labels }) => labels[system ?? ""] ?? Object.values(labels)[0] ?? id,
      density,
      locale,
      words,
    }),
    [
      sizes,
      measures,
      unit,
      units,
      setUnits,
      systems,
      system,
      setSystem,
      value,
      canChoose,
      setValue,
      available,
      density,
      locale,
      words,
    ],
  );

  const element = usePart(
    "div",
    "size-guide",
    "@container/size-guide relative flex w-full min-w-0 flex-col gap-4 [contain-intrinsic-inline-size:min(16rem,75vw)]",
    {
      ...props,
      children: children ?? (
        <>
          <div
            data-slot="size-guide-bar"
            className="flex min-w-0 flex-wrap items-center justify-between gap-2"
          >
            <SizeGuideSystems />
            <SizeGuideUnits className="ms-auto" />
          </div>
          <SizeGuideTable />
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
  return <GuideContext.Provider value={guide}>{element}</GuideContext.Provider>;
});

type SwitchProps = Omit<
  SegmentedControlProps<string>,
  "value" | "defaultValue" | "onValueChange" | "children"
>;

export type SizeGuideUnitsProps = SwitchProps;

/** Centimetres or inches. What was typed in the finder keeps its length. */
export const SizeGuideUnits = forwardRef<HTMLDivElement, SizeGuideUnitsProps>(
  function SizeGuideUnits(props, ref) {
    const { units, setUnits, words } = useGuide("SizeGuideUnits");
    return (
      <SegmentedControl<string>
        size="sm"
        aria-label={words.unit}
        {...props}
        ref={ref}
        data-slot="size-guide-units"
        value={units}
        onValueChange={(next) => setUnits(next as SizeGuideUnit)}
      >
        <SegmentedControlItem value="cm">{words.units.cm}</SegmentedControlItem>
        <SegmentedControlItem value="in">{words.units.in}</SegmentedControlItem>
      </SegmentedControl>
    );
  },
);

export type SizeGuideSystemsProps = SwitchProps;

/** Which system the first column shows. Draws nothing where there is only one. */
export const SizeGuideSystems = forwardRef<HTMLDivElement, SizeGuideSystemsProps>(
  function SizeGuideSystems(props, ref) {
    const { systems, system, setSystem, words } = useGuide("SizeGuideSystems");
    if (systems.length < 2) return null;
    return (
      <SegmentedControl<string>
        size="sm"
        aria-label={words.system}
        {...props}
        ref={ref}
        data-slot="size-guide-systems"
        value={system}
        onValueChange={setSystem}
      >
        {systems.map((each) => (
          <SegmentedControlItem key={each} value={each}>
            {each}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    );
  },
);

/** What an eye sees, and what a screen reader reads where that is something else. */
function Figure({ text, spoken }: { text: string; spoken?: string | undefined }): ReactElement {
  if (spoken === undefined || spoken === text) return <bdi suppressHydrationWarning>{text}</bdi>;
  return (
    <span data-slot="size-guide-figure" className="relative">
      {/* From left to right in every language, or 37–39 would become 39–37. */}
      <bdi dir="ltr" aria-hidden="true" suppressHydrationWarning>
        {text}
      </bdi>
      <span data-slot="size-guide-spoken" className="sr-only" suppressHydrationWarning>
        {spoken}
      </span>
    </span>
  );
}

/** The measures of all sizes as they are written, by the measure's id and the place of the size. */
function useFigures() {
  const { sizes, measures, unit, units, locale, words } = useGuide("SizeGuideTable");
  return useMemo(() => {
    const metric = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const write = (length: number) =>
      units === "in" ? writeInches(length, locale) : metric.format(length);
    const say = (length: number) => {
      if (units === "cm") return metric.format(length);
      const { whole, eighths } = splitInches(length);
      return words.inches(whole, eighths);
    };
    const columns = new Map<string, readonly ReactElement[]>();
    for (const { id } of measures) {
      const all =
        units === "in" ? inchesOf(sizes, id, unit) : sizes.map((size) => endsOf(size, id, unit));
      columns.set(
        id,
        all.map((ends, index) => {
          const key = sizes[index]?.id;
          if (!ends) return <Figure key={key} text="–" spoken={words.missing} />;
          const [from, to] = ends;
          const said = say(from);
          return from === to ? (
            // A whole number of inches needs no other words, whatever the digits of the language are.
            <Figure
              key={key}
              text={write(from)}
              spoken={said === String(from) ? undefined : said}
            />
          ) : (
            <Figure
              key={key}
              text={`${write(from)}–${write(to)}`}
              spoken={words.range(said, say(to))}
            />
          );
        }),
      );
    }
    return columns;
  }, [sizes, measures, unit, units, locale, words]);
}

/**
 * The name of a size, which can be pressed where sizes can be chosen, and what there is to know of it.
 * It breaks only in the list: a table would make its column as narrow as one letter.
 */
function Name({ size, breaks }: { size: SizeGuideSize; breaks?: boolean }): ReactElement {
  const { value, choose, isSoldOut, nameOf, words } = useGuide("SizeGuideTable");
  const isYours = size.id === value;
  const soldOut = isSoldOut(size.id);
  const name = <bdi>{nameOf(size)}</bdi>;
  return (
    <span
      data-slot="size-guide-name"
      className={cn(
        "inline-flex max-w-full items-center gap-2",
        breaks && "flex-wrap whitespace-normal wrap-anywhere",
      )}
    >
      {choose && !soldOut ? (
        <Button
          type="button"
          variant={isYours ? "default" : "outline"}
          size="sm"
          data-slot="size-guide-choose"
          aria-pressed={isYours}
          className={cn(
            "h-auto min-h-7 min-w-9 px-2.5 py-0.5",
            breaks && "max-w-full whitespace-normal",
          )}
        >
          {name}
        </Button>
      ) : (
        <span
          data-slot="size-guide-label"
          className={soldOut ? "text-muted-foreground line-through" : undefined}
        >
          {name}
        </span>
      )}
      {/* Kept apart in the name of the row as well. */}
      {(isYours || soldOut) && " "}
      {isYours && (
        <Badge data-slot="size-guide-yours" variant={choose ? "secondary" : "default"}>
          {words.yours}
        </Badge>
      )}
      {soldOut && (
        <Badge data-slot="size-guide-sold-out" variant="outline">
          {words.soldOut}
        </Badge>
      )}
    </span>
  );
}

export interface SizeGuideTableOwnProps {
  /** What the table is about. Default "Measures in centimetres". */
  caption?: ReactNode | undefined;
  /** Whether the other systems have columns of their own. Default `true`. */
  otherSystems?: boolean | undefined;
  /**
   * What happens in less than 384px: the table scrolls below its first column, or each size becomes a
   * short list of its own. Default `"scroll"`.
   */
  narrow?: "scroll" | "list" | undefined;
}

export type SizeGuideTableProps = SizeGuideTableOwnProps &
  Omit<TableProps, keyof SizeGuideTableOwnProps | "size" | "children">;

/** Marks the column under the pointer. Past React, which would draw all rows again at each move. */
function markColumn(event: PointerEvent<HTMLElement>, isOver: boolean) {
  const table = event.currentTarget;
  const cell = (event.target as Element).closest<HTMLTableCellElement>("td,th");
  const place = isOver && event.pointerType === "mouse" ? (cell?.cellIndex ?? -1) : -1;
  for (const [index, column] of table.querySelectorAll(":scope > colgroup > col").entries()) {
    column.toggleAttribute("data-over", index === place && index > 0);
  }
}

/** The sizes in rows, with a column for each measure. */
export const SizeGuideTable = forwardRef<HTMLElement, SizeGuideTableProps>(function SizeGuideTable(
  { caption, otherSystems = true, narrow = "scroll", containerClassName, className, ...props },
  ref,
) {
  const { sizes, measures, units, systems, system, value, choose, isSoldOut, density, words } =
    useGuide("SizeGuideTable");
  const figures = useFigures();
  const others = otherSystems ? systems.filter((each) => each !== system) : [];
  const title = caption ?? words.caption(units);
  const isList = narrow === "list";
  const press = ({ id }: SizeGuideSize) =>
    choose && !isSoldOut(id) ? () => choose(id) : undefined;
  return (
    <>
      <Table
        stickyHeader={props.maxHeight !== undefined}
        onPointerOver={(event) => markColumn(event, true)}
        onPointerLeave={(event) => markColumn(event, false)}
        {...props}
        ref={ref}
        size={density === "compact" ? "sm" : "md"}
        data-slot="size-guide-table"
        // The shadow of the first column reaches a pixel below the last row, and the box would scroll.
        containerClassName={cn(
          "pb-px",
          isList && "hidden @sm/size-guide:block",
          containerClassName,
        )}
        className={cn(
          "tabular-nums [&>colgroup>col[data-over]]:bg-[color-mix(in_oklab,var(--muted)_60%,transparent)]",
          className,
        )}
      >
        <TableCaption className="text-muted-foreground">{title}</TableCaption>
        <colgroup>
          <col />
          {others.map((each) => (
            <col key={each} />
          ))}
          {measures.map(({ id }) => (
            <col key={id} />
          ))}
        </colgroup>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" pin="start" className="py-1.5 align-bottom">
              {systems.length > 1 ? system : words.size}
            </TableHead>
            {others.map((each) => (
              <TableHead key={each} scope="col" className="py-1.5 align-bottom">
                {each}
              </TableHead>
            ))}
            {measures.map(({ id, label }) => (
              // A long name breaks, or a column of two digits would push the others out of sight.
              <TableHead
                key={id}
                scope="col"
                numeric
                className="whitespace-normal py-1.5 align-bottom"
              >
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sizes.map((size, row) => (
            <TableRow
              key={size.id}
              data-selected={size.id === value || undefined}
              data-value={size.id}
              onClick={press(size)}
              className={cn(
                "not-data-selected:hover:bg-(--glowyx-table-fill) not-data-selected:hover:[--glowyx-table-fill:color-mix(in_oklab,var(--muted)_60%,transparent)]",
                press(size) && "cursor-(--glowyx-cursor-action,pointer)",
              )}
            >
              <TableHead scope="row" pin="start" className="text-foreground">
                <Name size={size} />
              </TableHead>
              {others.map((each) => (
                <TableCell key={each}>
                  {size.labels[each] ? (
                    <bdi>{size.labels[each]}</bdi>
                  ) : (
                    <Figure text="–" spoken={words.missing} />
                  )}
                </TableCell>
              ))}
              {measures.map(({ id }) => (
                <TableCell key={id} numeric className="whitespace-nowrap">
                  {figures.get(id)?.[row]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {isList && (
        <section
          aria-label={typeof title === "string" ? title : words.caption(units)}
          data-slot="size-guide-list"
          className="flex flex-col gap-3 text-sm @sm/size-guide:hidden"
        >
          <p data-slot="size-guide-list-caption" className="font-medium text-muted-foreground">
            {title}
          </p>
          {sizes.map((size, row) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the button in it is for the keyboard, and its press ends up here
            // biome-ignore lint/a11y/noStaticElementInteractions: as above
            <div
              key={size.id}
              data-slot="size-guide-list-size"
              data-selected={size.id === value || undefined}
              onClick={press(size)}
              className="rounded-(--glowyx-size-guide-radius,--theme(--radius-lg)) border border-border p-3 data-selected:border-primary data-selected:bg-primary/12"
            >
              <div data-slot="size-guide-list-head" className="pb-2 font-medium">
                <Name size={size} breaks />
              </div>
              <dl data-slot="size-guide-list-measures" className="flex flex-col gap-1 tabular-nums">
                {[
                  ...others.map((each) => ({
                    id: `system ${each}`,
                    label: each,
                    figure: size.labels[each] ?? <Figure text="–" spoken={words.missing} />,
                  })),
                  ...measures.map(({ id, label }) => ({
                    id,
                    label,
                    figure: figures.get(id)?.[row],
                  })),
                ].map(({ id, label, figure }) => (
                  <div
                    key={id}
                    data-slot="size-guide-list-row"
                    className="flex justify-between gap-3"
                  >
                    <dt
                      data-slot="size-guide-list-label"
                      className="min-w-0 text-muted-foreground wrap-anywhere"
                    >
                      {label}
                    </dt>
                    <dd data-slot="size-guide-list-figure" className="shrink-0">
                      {figure}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
      )}
    </>
  );
});

/** What somebody has typed, in the unit it was typed in. */
interface Typed {
  text: string;
  units: SizeGuideUnit;
}

export interface SizeGuideFinderOwnProps {
  /** The ids of the measures to ask for. Default: all of them. */
  measures?: readonly string[] | undefined;
  /**
   * What to take when the measures leave two sizes: the smaller for a close fit, or the larger. A loose
   * fit takes one more where they leave no doubt. Default `"regular"`.
   */
  fit?: SizeGuideFit | undefined;
  /** A drawing of where to measure, beside the fields. */
  picture?: ReactNode | undefined;
  /** Runs with each new answer, and with `null` when there is none. The measures aren't in it. */
  onAnswer?: ((answer: SizeGuideAnswer | null) => void) | undefined;
}

export type SizeGuideFinderProps = SizeGuideFinderOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof SizeGuideFinderOwnProps | "children">;

/** Asks for measures and names the size. What is typed stays in the browser. */
export const SizeGuideFinder = forwardRef<HTMLDivElement, SizeGuideFinderProps>(
  function SizeGuideFinder(
    { measures: asked, fit = "regular", picture, onAnswer, className, ...props },
    ref,
  ) {
    const { sizes, measures, unit, units, value, choose, isSoldOut, nameOf, locale, words } =
      useGuide("SizeGuideFinder");
    const [typed, setTyped] = useState<Readonly<Record<string, Typed>>>({});
    // Half a number would have an answer of its own: 9 cm on the way to 95.
    const [settled, setSettled] = useState(typed);
    const settle = useDebouncedCallback(setSettled, 500);
    const fields = measures.filter(({ id }) => !asked || asked.includes(id));

    const lengthOf = (one: Typed | undefined) => {
      const length = one && readLength(one.text, locale);
      return length ? toCm(length, one.units) : null;
    };
    const answer = findSize(
      sizes,
      Object.fromEntries(fields.map(({ id }) => [id, lengthOf(settled[id])])),
      fit,
      unit,
    );
    const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, useGrouping: false });
    /** As it was typed, or the same length in the other unit. */
    const shown = (one: Typed | undefined) => {
      if (!one || one.units === units) return one?.text ?? "";
      const length = lengthOf(one);
      return length === null ? one.text : amount.format(fromCm(length, units));
    };

    const named = (id: string | null) => {
      const size = sizes.find((each) => each.id === id);
      return size ? nameOf(size) : "";
    };
    const found = answer?.size ?? null;
    const sentence = ((): string => {
      if (!answer) return words.hint;
      const size = named(answer.size);
      const labelOf = (id: string) => measures.find((each) => each.id === id)?.label ?? id;
      if (answer.reason === "unclear") return words.unclear;
      if (answer.reason === "outside") {
        const { measure = "", outside } = answer.matches.find((one) => one.outside) ?? {};
        return words.outside(labelOf(measure), outside ?? "above");
      }
      if (!answer.between) return words.fits({ size, fit });
      const [smaller, larger] = answer.between.map(named) as [string, string];
      if (answer.reason === "between") return words.between({ smaller, larger, size, fit });
      const telling = answer.matches.filter((one) => one.between || one.sizes.length === 1);
      return words.differs({
        measures: telling.map(({ measure, sizes }) => ({
          label: labelOf(measure),
          size: sizes.map(named).join("/"),
        })),
        size,
        fit,
      });
    })();
    const isGone = found !== null && isSoldOut(found);
    const text = isGone ? `${sentence} ${words.gone(named(found))}` : sentence;

    // It has waited for a pause already.
    const { announce, region } = useAnnounce({ delay: 100 });
    const report = useStableCallback(() => {
      if (answer) announce(text);
      onAnswer?.(answer);
    });
    const key = JSON.stringify(answer);
    const last = useRef(key);
    useEffect(() => {
      if (last.current === key) return;
      last.current = key;
      report();
    }, [key, report]);

    return (
      <div
        {...props}
        ref={ref}
        data-slot="size-guide-finder"
        className={cn(
          "relative flex min-w-0 flex-col gap-4",
          picture != null && "@lg/size-guide:flex-row @lg/size-guide:items-start",
          className,
        )}
      >
        {picture != null && (
          <div
            data-slot="size-guide-picture"
            className="mx-auto w-full max-w-40 shrink-0 @lg/size-guide:mx-0"
          >
            {picture}
          </div>
        )}
        <div data-slot="size-guide-questions" className="flex min-w-0 flex-1 flex-col gap-4">
          <div
            data-slot="size-guide-fields"
            className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3"
          >
            {fields.map(({ id, label, help }) => {
              const one = typed[id];
              const isWrong = !!settled[id]?.text.trim() && lengthOf(settled[id]) === null;
              return (
                <Field key={id} invalid={isWrong}>
                  <FieldLabel>{label}</FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      // Room for "37 1/2": two fields stand side by side on a phone, each with its unit.
                      className="min-w-12 flex-[1_1_3rem]"
                      inputMode="decimal"
                      autoComplete="off"
                      value={shown(one)}
                      onValueChange={(text) => {
                        const next = { ...typed, [id]: { text, units } };
                        setTyped(next);
                        settle(next);
                      }}
                      onBlur={() => settle.flush()}
                      onKeyDown={(event) => {
                        // It isn't part of a form around it.
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        settle.flush();
                      }}
                    />
                    <InputGroupAddon align="end">
                      <InputGroupText>{words.units[units]}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {help != null && <FieldDescription>{help}</FieldDescription>}
                  {isWrong && (
                    <FieldError>
                      {words.unreadable(amount.format(units === "in" ? 37.5 : 95))}
                    </FieldError>
                  )}
                </Field>
              );
            })}
          </div>
          <div
            data-slot="size-guide-answer"
            data-reason={answer?.reason}
            className="flex min-h-16 min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-(--glowyx-size-guide-radius,--theme(--radius-lg)) bg-muted px-4 py-3"
          >
            {found !== null && (
              <span
                aria-hidden="true"
                data-slot="size-guide-found"
                className="min-w-0 font-semibold text-3xl text-primary leading-none wrap-anywhere"
              >
                <bdi>{named(found)}</bdi>
              </span>
            )}
            <p
              data-slot="size-guide-sentence"
              className={cn(
                "min-w-0 flex-1 basis-40 text-sm wrap-anywhere",
                !answer && "text-muted-foreground",
              )}
            >
              {text}
            </p>
            {choose && found !== null && !isGone && (
              <Button
                type="button"
                size="sm"
                variant={found === value ? "outline" : "default"}
                data-slot="size-guide-take"
                className="h-auto min-h-8 max-w-full whitespace-normal py-1"
                onClick={() => choose(found)}
              >
                {found === value && <CheckIcon aria-hidden="true" />}
                {found === value ? words.yours : words.choose(named(found))}
              </Button>
            )}
          </div>
        </div>
        {region}
      </div>
    );
  },
);
