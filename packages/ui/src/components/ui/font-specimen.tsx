"use client";

import { cn } from "cn";
import { TextAlignCenterIcon, TextAlignEndIcon, TextAlignStartIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  createElement,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type CellPosition, useGridCells } from "../../hooks/use-grid-cells.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useVirtualRows, type VirtualRow } from "../../hooks/use-virtual-rows.js";
import { useWebFont } from "../../hooks/use-web-font.js";
import {
  codeOf,
  type FontGlyphSet,
  letterCheck,
  letterLines,
  lettersOf,
  sampleOf,
} from "../../lib/font-specimen-letters.js";
import { nearestWeight, type WebFont, type WebFontSource } from "../../lib/load-web-font.js";
import { observeSize } from "../../lib/observe-size.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import { Slider, SliderLabel, SliderValue } from "./slider.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup } from "./toggle-group.js";

/** Every word that the parts write. */
export interface FontSpecimenLabels {
  /** The line under the font's name. */
  about: (font: WebFont) => string;
  /** The headings, and the names of the lists and of the grid. */
  sizes: string;
  weights: string;
  letters: string;
  /** Also the name of the field. */
  tester: string;
  /** `"Semibold"` for 600. */
  weightName: (weight: number) => string;
  /** What a screen reader says of a letter in the grid. */
  letter: (letter: string, code: string, isMissing: boolean) => string;
  /** Under the large letter, when the font lacks it. */
  missing: string;
  copy: string;
  copied: string;
  baseline: string;
  xHeight: string;
  capitals: string;
  size: string;
  weight: string;
  width: string;
  spacing: string;
  line: string;
  align: string;
  start: string;
  center: string;
  end: string;
  features: string;
  /** When the font can't be had. */
  failed: (family: string) => string;
  retry: string;
}

const weightNames = [
  "Thin",
  "Extra light",
  "Light",
  "Regular",
  "Medium",
  "Semibold",
  "Bold",
  "Extra bold",
  "Black",
  "Extra black",
];
const classNames = {
  sans: "Sans serif",
  serif: "Serif",
  slab: "Slab serif",
  mono: "Monospaced",
  display: "Display",
  handwriting: "Handwriting",
};

const english: FontSpecimenLabels = {
  about: ({ class: kind, weights, scripts }) =>
    [
      kind && classNames[kind],
      weights && (weights.length === 1 ? "One weight" : `${weights.length} weights`),
      scripts?.join(", "),
    ]
      .filter(Boolean)
      .join(" · "),
  sizes: "Sizes",
  weights: "Weights",
  letters: "Letters",
  tester: "Try the font",
  weightName: (weight) =>
    weightNames[Math.max(0, Math.min(Math.round(weight / 100) - 1, 9))] as string,
  letter: (letter, code, isMissing) => `${letter}, ${code}${isMissing ? ", not in this font" : ""}`,
  missing: "Not in this font",
  copy: "Copy the letter",
  copied: "Copied",
  baseline: "Baseline",
  xHeight: "x-height",
  capitals: "Capitals",
  size: "Size",
  weight: "Weight",
  width: "Width",
  spacing: "Letter spacing",
  line: "Line height",
  align: "Alignment",
  start: "Start",
  center: "Centre",
  end: "End",
  features: "Features",
  failed: (family) => `${family} can’t be shown, because it didn’t load.`,
  retry: "Try again",
};

export interface FontPartOwnProps {
  /** An entry of Font List, or a font of your own. Default: the one of the FontSpecimen around it. */
  font?: WebFont | undefined;
  /** Where the font's files are, as in useWebFont. Without it, the page has to have the font. */
  source?: WebFontSource | undefined;
  /** In place of `font`: a `font-family` that the page has already. */
  fontFamily?: string | undefined;
  /** How large the samples are. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** The words, for another language. Each one that is left out stays English. */
  labels?: Partial<FontSpecimenLabels> | undefined;
}

type Shared = Pick<FontPartOwnProps, "font" | "source" | "size" | "labels"> & {
  /** Whether a FontSpecimen says for all its parts that the font didn't come. */
  isTold?: boolean | undefined;
};
const SpecimenContext = createContext<Shared>({});

/** The font of a part, how far it is, and the words. */
function useSpecimen(
  own: FontPartOwnProps,
  { weights, italic }: { weights?: readonly number[] | undefined; italic?: boolean } = {},
) {
  const context = useContext(SpecimenContext);
  const { fontFamily } = own;
  const font: WebFont | undefined =
    own.font ??
    (fontFamily === undefined
      ? context.font
      : { family: fontFamily, source: "system", stack: fontFamily });
  if (!font)
    throw new Error("Glowyx UI: a part of Font Specimen needs a font, a fontFamily or the whole.");
  const source = own.source ?? context.source;
  const web = useWebFont(font, { source, weights, italic });
  const isMissing = web.status === "error";
  return {
    font,
    // A font of the page is drawn by its name at once, so that a server draws the finished thing.
    fontFamily: source ? web.fontFamily : (font.stack ?? `"${font.family}", ${web.fontFamily}`),
    isLoading: Boolean(source) && web.status !== "ready",
    isReady: web.status === "ready",
    /** Any font of the stack will do, and not only the first. */
    isStack: fontFamily === undefined && font.source === "system",
    size: own.size ?? context.size ?? "md",
    labels: { ...english, ...context.labels, ...own.labels },
    sample: sampleOf(font.scripts),
    isMissing,
    canRetry: Boolean(source),
    retry: web.retry,
    isTold: context.isTold && !own.font && fontFamily === undefined,
  };
}
type Specimen = ReturnType<typeof useSpecimen>;

/** Says that a font didn't come, and lets people ask again. */
function Failure({ specimen }: { specimen: Specimen }) {
  const { font, labels, isMissing, canRetry, retry, isTold } = specimen;
  if (!isMissing || isTold) return null;
  return (
    <div
      role="status"
      data-slot="font-specimen-failure"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground text-sm not-last:mb-4 [article>&]:mb-0"
    >
      <p>{labels.failed(font.family)}</p>
      {canRetry && (
        <Button size="sm" variant="outline" onClick={retry}>
          {labels.retry}
        </Button>
      )}
    </div>
  );
}

const captionClasses = "font-mono text-muted-foreground text-xs";
/** Beside a sample, lower than the smallest: a row stays as high as it is when another font comes. */
const rowCaptionClasses = `${captionClasses} @lg:leading-none`;
/** A quiet bar where the letters will be. They are there for screen readers, and for forced colours. */
const loadingClasses =
  "data-loading:rounded-sm data-loading:bg-[linear-gradient(var(--muted),var(--muted))] data-loading:bg-size-[100%_0.6em] data-loading:bg-center data-loading:bg-no-repeat data-loading:text-transparent";

const rem = (px: number) => `${px / 16}rem`;
/** Marks above and below the letters need more room in scripts other than these. */
const lineOf = (lang: string) => (/^(en|ru|el|he|hy|ka)$/.test(lang) ? 1.3 : 1.75);

interface LineProps {
  specimen: Specimen;
  text: string;
  px: number;
  weight?: number | undefined;
  italic?: boolean | undefined;
  isRepeat?: boolean | undefined;
}

/** A line in the font that never wraps, since samples are compared by their size. */
function Line({ specimen, text, px, weight = 400, italic, isRepeat }: LineProps) {
  const { sample, fontFamily, isLoading } = specimen;
  return (
    <p
      lang={sample.lang}
      dir={sample.dir}
      // Nobody wants to hear the same sentence eight times.
      aria-hidden={isRepeat || undefined}
      data-slot="font-specimen-line"
      data-loading={isLoading ? "" : undefined}
      className={cn(
        "min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap text-foreground",
        loadingClasses,
      )}
      style={{
        fontFamily,
        fontWeight: weight,
        fontStyle: italic ? "italic" : undefined,
        fontSize: rem(px),
        lineHeight: lineOf(sample.lang),
      }}
    >
      {text}
    </p>
  );
}

const listClasses = "border-border border-y [&>li]:border-border [&>li+li]:border-t";
const rowClasses =
  "grid items-baseline gap-x-6 gap-y-1 py-3 @lg:grid-cols-[8rem_minmax(0,1fr)] @lg:py-2";

type DivProps = ComponentPropsWithoutRef<"div">;

export interface FontWaterfallOwnProps extends FontPartOwnProps {
  /** The line that is shown. Default: a sentence in the script that the font is made for. */
  text?: string | undefined;
  /** In px at the browser's normal text size. Default: eight from 12 to 72, or from 16 to 96 in `lg`. */
  sizes?: readonly number[] | undefined;
  /** Default `400`. */
  weight?: number | undefined;
}
export interface FontWaterfallProps
  extends FontWaterfallOwnProps,
    Omit<DivProps, keyof FontWaterfallOwnProps | "children"> {}

const waterfall = {
  md: [12, 14, 16, 20, 24, 32, 48, 72],
  lg: [16, 18, 20, 24, 32, 48, 72, 96],
};

/** The same line in one size after the other. */
export const FontWaterfall = forwardRef<HTMLDivElement, FontWaterfallProps>(function FontWaterfall(
  { font, source, fontFamily, size, labels, text, sizes, weight = 400, className, ...props },
  ref,
) {
  const specimen = useSpecimen(
    { font, source, fontFamily, size, labels },
    { weights: useMemo(() => [weight], [weight]) },
  );
  return (
    <div
      ref={ref}
      data-slot="font-waterfall"
      data-size={specimen.size}
      className={cn("@container min-w-0", className)}
      {...props}
    >
      <Failure specimen={specimen} />
      <ul data-slot="font-specimen-list" aria-label={specimen.labels.sizes} className={listClasses}>
        {(sizes ?? waterfall[specimen.size]).map((px, index) => (
          <li
            key={px}
            data-slot="font-specimen-row"
            className={cn(rowClasses, "@lg:grid-cols-[3rem_minmax(0,1fr)]")}
          >
            <span data-slot="font-specimen-caption" className={rowCaptionClasses}>
              {px} px
            </span>
            <Line
              specimen={specimen}
              text={text ?? specimen.sample.text}
              px={px}
              weight={weight}
              isRepeat={index > 0}
            />
          </li>
        ))}
      </ul>
    </div>
  );
});

export interface FontWeightsOwnProps extends FontPartOwnProps {
  /** Default: those of the font, or 400 and 700. */
  weights?: readonly number[] | undefined;
  /** Shows the italics below each weight, if the font has them. Default `false`. */
  italic?: boolean | undefined;
  /** The line that is shown. Default: a sentence in the script that the font is made for. */
  text?: string | undefined;
}
export interface FontWeightsProps
  extends FontWeightsOwnProps,
    Omit<DivProps, keyof FontWeightsOwnProps | "children"> {}

const usualWeights = [400, 700];

/** The same line in each weight of the font, with its name. */
export const FontWeights = forwardRef<HTMLDivElement, FontWeightsProps>(function FontWeights(
  { font, source, fontFamily, size, labels, weights, italic = false, text, className, ...props },
  ref,
) {
  const context = useContext(SpecimenContext);
  const shown = weights ?? (font ?? context.font)?.weights ?? usualWeights;
  const own = { font, source, fontFamily, size, labels };
  const upright = useSpecimen(own, { weights: shown });
  const slanted = useSpecimen(own, { weights: shown, italic });
  const lines = italic && upright.font.italic !== false ? [upright, slanted] : [upright];
  return (
    <div
      ref={ref}
      data-slot="font-weights"
      data-size={upright.size}
      className={cn("@container min-w-0", className)}
      {...props}
    >
      <Failure specimen={upright.isMissing ? upright : slanted} />
      <ul
        data-slot="font-specimen-list"
        aria-label={upright.labels.weights}
        className={listClasses}
      >
        {shown.map((weight, index) => (
          <li key={weight} data-slot="font-specimen-row" className={rowClasses}>
            <span data-slot="font-specimen-caption" className={rowCaptionClasses}>
              {upright.labels.weightName(weight)} {weight}
            </span>
            <div data-slot="font-weights-lines" className="min-w-0">
              {lines.map((specimen, line) => (
                <Line
                  key={specimen === upright ? "upright" : "italic"}
                  specimen={specimen}
                  text={text ?? specimen.sample.text}
                  px={upright.size === "lg" ? 40 : 28}
                  weight={weight}
                  italic={line === 1}
                  isRepeat={index + line > 0}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
});

/** The letters of a font that it lacks, looked for a few at a time. */
function useMissing(
  { fontFamily, isReady, isStack }: Specimen,
  letters: readonly string[],
): ReadonlySet<string> {
  const [found, setFound] = useState<{ family: string; checked: Map<string, boolean> }>({
    family: "",
    checked: new Map(),
  });
  const checked = found.family === fontFamily ? found.checked : undefined;
  useEffect(() => {
    if (!isReady) return;
    const next = letters.filter((letter) => !checked?.has(letter));
    if (next.length === 0) return;
    const timer = setTimeout(() => {
      const has = letterCheck(fontFamily, isStack);
      const all = new Map(checked);
      const end = performance.now() + 8;
      for (const letter of next) {
        // The rest waits, so that the page goes on answering.
        if (has && performance.now() > end) break;
        all.set(letter, has ? has(letter) : true);
      }
      setFound({ family: fontFamily, checked: all });
    });
    return () => clearTimeout(timer);
  }, [fontFamily, isReady, isStack, letters, checked]);
  return useMemo(
    () => new Set([...(checked ?? [])].flatMap(([letter, isThere]) => (isThere ? [] : letter))),
    [checked],
  );
}

/** Letters whose small ones have a height of their own. */
const hasHeights = /[^\p{L}]|\p{Script=Latin}|\p{Script=Greek}|\p{Script=Cyrillic}/u;

/** The chosen letter, large and between its lines. */
function LargeLetter({
  specimen,
  letter,
  isMissing,
}: {
  specimen: Specimen;
  letter: string;
  isMissing: boolean;
}) {
  const { fontFamily, isLoading, isReady, labels, sample } = specimen;
  const [lines, setLines] = useState<ReturnType<typeof letterLines>>(null);
  useEffect(() => {
    // eslint-disable-next-line -- only a browser can measure it, once the page is awake
    if (isReady) setLines(letterLines(fontFamily));
  }, [fontFamily, isReady]);
  const heights = lines && hasHeights.test(letter) ? lines : null;
  // In a square of 100, with letters of 64: room for what hangs below and for marks above.
  const baseline = 68;
  const guides: [string, number][] = [
    ...(heights
      ? ([
          [labels.capitals, baseline - heights.capitals * 64],
          [labels.xHeight, baseline - heights.xHeight * 64],
        ] as [string, number][])
      : []),
    [labels.baseline, baseline],
  ];
  return (
    <div data-slot="font-glyphs-letter" className="min-w-0 @2xl:sticky @2xl:top-4 @2xl:self-start">
      <div
        aria-hidden="true"
        data-slot="font-glyphs-drawing"
        className="relative aspect-square w-full max-w-60 overflow-hidden rounded-(--glowyx-font-specimen-radius,--theme(--radius-lg)) border border-border bg-background"
      >
        {guides.map(([name, y]) => (
          <div
            key={name}
            data-slot="font-glyphs-line"
            className="absolute inset-x-0 border-primary/40 border-t forced-colors:border-[GrayText]"
            style={{ top: `${y}%` }}
          >
            <span
              data-slot="font-glyphs-line-name"
              className="absolute start-2 bottom-0.5 font-mono text-[0.625rem] text-muted-foreground leading-none"
            >
              {name}
            </span>
          </div>
        ))}
        <svg
          aria-hidden="true"
          data-slot="font-glyphs-svg"
          viewBox="0 0 100 100"
          className="absolute inset-0 size-full overflow-visible"
        >
          {!isLoading && (
            <text
              x="50"
              y={baseline}
              data-slot="font-glyphs-text"
              textAnchor="middle"
              lang={sample.lang}
              fontSize="64"
              className={isMissing ? "fill-muted-foreground" : "fill-foreground"}
              style={{ fontFamily }}
            >
              {letter}
            </text>
          )}
        </svg>
      </div>
      <div
        data-slot="font-glyphs-footer"
        className="mt-2 flex max-w-60 items-center justify-between gap-2"
      >
        <p data-slot="font-glyphs-facts" className="min-w-0">
          <span data-slot="font-glyphs-code" className="block font-mono text-foreground text-sm">
            {codeOf(letter)}
          </span>
          {isMissing && (
            <span data-slot="font-glyphs-missing" className="block text-muted-foreground text-xs">
              {labels.missing}
            </span>
          )}
        </p>
        <CopyButton size="sm" value={letter} label={labels.copy} copiedLabel={labels.copied} />
      </div>
    </div>
  );
}

export interface FontGlyphsOwnProps extends FontPartOwnProps {
  /**
   * Which letters are shown: names of sets, or a text whose letters are taken. Default `"letters"`,
   * `"figures"` and `"punctuation"`.
   */
  sets?: readonly (FontGlyphSet | (string & {}))[] | undefined;
  /** The large letter, when you hold it yourself. */
  value?: string | undefined;
  /** The large letter at the start. Default: the first one. */
  defaultValue?: string | undefined;
  onValueChange?: ((letter: string) => void) | undefined;
}
export interface FontGlyphsProps
  extends FontGlyphsOwnProps,
    Omit<DivProps, keyof FontGlyphsOwnProps | "children"> {}

const usualSets: readonly FontGlyphSet[] = ["letters", "figures", "punctuation"];
/** With more rows than this, only those near the window are drawn. */
const MANY = 200;
const noKeys = () => 0;
type DrawnRow = { index: number } & Partial<Pick<VirtualRow, "gap" | "measure">>;

/** The letters of a font as a table to go through. Those that it lacks are greyed out. */
export const FontGlyphs = forwardRef<HTMLDivElement, FontGlyphsProps>(function FontGlyphs(
  {
    font,
    source,
    fontFamily,
    size,
    labels: ownLabels,
    sets = usualSets,
    value,
    defaultValue,
    onValueChange,
    className,
    ...props
  },
  ref,
) {
  const specimen = useSpecimen({ font, source, fontFamily, size, labels: ownLabels });
  const { labels, sample, isLoading } = specimen;
  const wanted = JSON.stringify([sets, specimen.font.scripts]);
  const letters = useMemo(() => {
    const [sets, scripts] = JSON.parse(wanted) as [string[], string[] | null];
    return lettersOf(sets, scripts ?? undefined);
  }, [wanted]);
  // Until somebody chooses one, it is the first letter of whichever font is shown.
  const [choice, setChoice] = useControllableState<string | undefined>({
    value,
    defaultValue,
    onValueChange: (letter = "") => onValueChange?.(letter),
  });
  const chosen = choice ?? letters[0] ?? "";

  // The browser decides how many fit into a row, and is asked for the number once it has.
  const [columns, setColumns] = useState(8);
  const table = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = table.current;
    if (!element) return;
    const count = () => {
      const all = getComputedStyle(element).gridTemplateColumns.split(" ").length;
      if (all > 1) setColumns(all);
    };
    count();
    return observeSize(element, count);
  }, []);

  const rowCount = Math.ceil(letters.length / columns);
  const isLong = rowCount > MANY;
  const [at, setAt] = useState(() => Math.max(0, letters.indexOf(chosen)));
  const last = letters.length - 1;
  const cellOf = (index: number): CellPosition => ({
    row: Math.floor(index / columns),
    column: index % columns,
  });
  const rows = useVirtualRows({
    count: isLong ? rowCount : 0,
    getKey: isLong ? (index) => `${columns}:${index}` : noKeys,
    estimate: specimen.size === "lg" ? 60 : 48,
    scroller: "page",
    keep: [cellOf(at).row],
  });
  const choose = (cell: CellPosition) => {
    const letter = letters[cell.row * columns + cell.column];
    if (letter !== undefined) setChoice(letter);
  };
  const grid = useGridCells({
    rowCount,
    columnCount: columns,
    active: cellOf(Math.min(at, Math.max(0, last))),
    onActiveChange: ({ row, column }) => {
      const next = row * columns + column;
      // The last row may be short: its end is the last letter.
      if (next > last) grid.focus(cellOf(last));
      else setAt(next);
    },
    onReveal: ({ row }) => {
      if (isLong) rows.scrollToIndex(row, { align: "nearest" });
    },
    onEdit: (cell, key) => {
      if (key === undefined) return choose(cell);
      const index = letters.indexOf(key);
      if (index >= 0) grid.focus(cellOf(index));
    },
  });
  const { onKeyDown, ref: gridRef, ...gridProps } = grid.gridProps;
  const setTable = useMergedRefs<HTMLDivElement>(table, gridRef);

  const drawn: readonly DrawnRow[] = isLong
    ? rows.items
    : Array.from({ length: rowCount }, (_, index) => ({ index }));
  const from = drawn[0]?.index ?? 0;
  const to = (drawn[drawn.length - 1]?.index ?? 0) + 1;
  const inView = useMemo(
    () => [chosen, ...(isLong ? letters.slice(from * columns, to * columns) : letters)],
    [chosen, letters, isLong, from, to, columns],
  );
  const missing = useMissing(specimen, inView);

  return (
    <div
      ref={ref}
      data-slot="font-glyphs"
      data-size={specimen.size}
      className={cn("@container min-w-0", className)}
      {...props}
    >
      <Failure specimen={specimen} />
      <div data-slot="font-glyphs-body" className="grid gap-6 @2xl:grid-cols-[15rem_minmax(0,1fr)]">
        <LargeLetter specimen={specimen} letter={chosen} isMissing={missing.has(chosen)} />
        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: gridProps has the role */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: the same */}
        <div
          {...gridProps}
          ref={setTable}
          aria-label={labels.letters}
          aria-rowcount={isLong ? rowCount : undefined}
          onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
            onKeyDown?.(event);
            if (event.key !== " " || event.defaultPrevented) return;
            // Not a page further.
            event.preventDefault();
            choose(cellOf(at));
          }}
          lang={sample.lang}
          dir={sample.dir}
          data-slot="font-glyphs-grid"
          data-loading={isLoading ? "" : undefined}
          className={cn(
            "grid min-w-0 content-start self-start ps-px pt-px",
            specimen.size === "lg"
              ? "grid-cols-[repeat(auto-fill,minmax(var(--glowyx-font-specimen-cell-size,3.5rem),1fr))] text-3xl"
              : "grid-cols-[repeat(auto-fill,minmax(var(--glowyx-font-specimen-cell-size,2.75rem),1fr))] text-xl",
          )}
          style={isLong ? { paddingTop: rows.before, paddingBottom: rows.after } : undefined}
        >
          {drawn.map((row) => (
            // Not a table: its columns are as many as fit, and mean nothing.
            // biome-ignore lint/a11y/useSemanticElements: see above
            // biome-ignore lint/a11y/useFocusableInteractive: its cells take the focus
            <div
              key={row.index}
              role="row"
              aria-rowindex={isLong ? row.index + 1 : undefined}
              ref={row.measure}
              data-slot="font-glyphs-row"
              className={isLong ? "col-span-full grid grid-cols-subgrid" : "contents"}
              style={row.gap === undefined ? undefined : { marginTop: row.gap }}
            >
              {letters
                .slice(row.index * columns, (row.index + 1) * columns)
                .map((letter, column) => {
                  const cell = { row: row.index, column };
                  const isMissing = missing.has(letter);
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the grid has the keys
                    // biome-ignore lint/a11y/useSemanticElements: see above
                    // biome-ignore lint/a11y/useFocusableInteractive: cellProps has the tabIndex
                    <div
                      key={letter}
                      {...grid.cellProps(cell)}
                      role="gridcell"
                      aria-label={labels.letter(letter, codeOf(letter), isMissing)}
                      aria-selected={letter === chosen}
                      onClick={() => choose(cell)}
                      data-slot="font-glyphs-cell"
                      data-missing={isMissing ? "" : undefined}
                      className={cn(
                        "relative -ms-px -mt-px flex aspect-square min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center overflow-hidden border border-border leading-none",
                        "hover:bg-accent focus-visible:z-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
                        "aria-selected:z-1 aria-selected:border-primary aria-selected:bg-primary/10 forced-colors:aria-selected:border-[Highlight] forced-colors:aria-selected:border-2",
                        "data-missing:bg-muted data-missing:font-sans data-missing:text-muted-foreground data-missing:text-sm",
                      )}
                      style={isMissing ? undefined : { fontFamily: specimen.fontFamily }}
                    >
                      <span
                        aria-hidden="true"
                        data-slot="font-glyphs-sign"
                        className={isLoading ? "invisible" : undefined}
                      >
                        {letter}
                      </span>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

export type FontTesterControl =
  "size" | "weight" | "width" | "spacing" | "line" | "align" | "features";

export interface FontTesterSettings {
  /** In px at the browser's normal text size. */
  size: number;
  weight: number;
  /** In per cent, for a font with an axis for it. */
  width: number;
  /** Between the letters, in em. */
  spacing: number;
  /** The height of a line, as a number of times the size. */
  line: number;
  align: "start" | "center" | "end";
  /** The OpenType features that are on, by their tags. */
  features: readonly string[];
}

export interface FontTesterOwnProps extends FontPartOwnProps {
  /** The text, when you hold it yourself. */
  value?: string | undefined;
  /** The text at the start. Default: a sentence in the script that the font is made for. */
  defaultValue?: string | undefined;
  onValueChange?: ((text: string) => void) | undefined;
  /** Shown while the field is empty. Default: the text at the start. */
  placeholder?: string | undefined;
  /** A block of text, in which Enter begins a line. Default `false`: one line. */
  multiline?: boolean | undefined;
  /**
   * What can be changed. Weight and width show only for a font that has several, and the line height
   * only for a block. Default: all but `"features"`.
   */
  controls?: readonly FontTesterControl[] | undefined;
  /** The OpenType features to switch, for `"features"`. Name those that your font has. */
  features?: readonly { tag: string; label: string }[] | undefined;
  /** Where the controls stand at the start. */
  defaultSettings?: Partial<FontTesterSettings> | undefined;
  /** Called with all of them when one changes. */
  onSettingsChange?: ((settings: FontTesterSettings) => void) | undefined;
}
export interface FontTesterProps
  extends FontTesterOwnProps,
    Omit<DivProps, keyof FontTesterOwnProps | "children"> {}

const usualControls: readonly FontTesterControl[] = [
  "size",
  "weight",
  "width",
  "spacing",
  "line",
  "align",
];
const usualFeatures = [
  { tag: "onum", label: "Old-style figures" },
  { tag: "tnum", label: "Tabular figures" },
  { tag: "zero", label: "Slashed zero" },
];
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

interface DialProps {
  label: string;
  /** The value in words. */
  words: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onValueChange: (value: number) => void;
}

function Dial({ label, words, ...props }: DialProps) {
  const input = useRef<HTMLInputElement>(null);
  // Slider says a number of its own accord, and "600" alone tells nobody what it is.
  useIsomorphicLayoutEffect(() => {
    input.current?.setAttribute("aria-valuetext", words);
  });
  return (
    <Slider inputRef={input} {...props}>
      <SliderLabel>{label}</SliderLabel>
      <SliderValue>{() => words}</SliderValue>
    </Slider>
  );
}

const textClasses =
  "col-start-1 row-start-1 w-full min-w-0 bg-transparent p-0 text-foreground focus-visible:outline-hidden placeholder:text-muted-foreground";
/** Whoever writes sees it, in the stand-in for as long as the font isn't there. */
const typingClasses = "data-loading:focus:bg-none data-loading:focus:text-foreground";

/** A field to type in, in the font, with what can be set below it. */
export const FontTester = forwardRef<HTMLDivElement, FontTesterProps>(function FontTester(
  {
    font: ownFont,
    source,
    fontFamily: ownFamily,
    size,
    labels: ownLabels,
    value,
    defaultValue,
    onValueChange,
    placeholder,
    multiline = false,
    controls = usualControls,
    features = usualFeatures,
    defaultSettings,
    onSettingsChange,
    className,
    ...props
  },
  ref,
) {
  const [set, setSet] = useState<Partial<FontTesterSettings>>(defaultSettings ?? {});
  const wantedWeight = set.weight ?? 400;
  const specimen = useSpecimen(
    { font: ownFont, source, fontFamily: ownFamily, size, labels: ownLabels },
    { weights: useMemo(() => [wantedWeight], [wantedWeight]) },
  );
  const { font, labels, sample } = specimen;
  const start = defaultValue ?? sample.text;
  // Until somebody writes, it is the sentence for whichever font is shown.
  const [written, setText] = useControllableState<string | undefined>({
    value,
    defaultValue,
    onValueChange: (text = "") => onValueChange?.(text),
  });
  const text = written ?? start;

  const weights = useMemo(() => [...(font.weights ?? [])].sort((a, b) => a - b), [font.weights]);
  const width = font.axes?.find(({ tag }) => tag === "wdth");
  // Another font may not go as far as the one before.
  const now: FontTesterSettings = {
    size: clamp(set.size ?? (specimen.size === "lg" ? 64 : 40), 12, 160),
    weight: font.variable
      ? clamp(wantedWeight, weights[0] ?? 1, weights[weights.length - 1] ?? 1000)
      : nearestWeight(font, wantedWeight),
    width: clamp(set.width ?? 100, width?.min ?? 100, width?.max ?? 100),
    spacing: clamp(set.spacing ?? 0, -0.1, 0.5),
    line: clamp(set.line ?? lineOf(sample.lang), 0.8, 2.5),
    align: set.align ?? "start",
    features: set.features ?? [],
  };
  const change = (next: Partial<FontTesterSettings>) => {
    setSet((last) => ({ ...last, ...next }));
    onSettingsChange?.({ ...now, ...next });
  };

  // Each weight may be a file of its own. While the next one is on its way, the last one stays.
  const [last, setLast] = useState({ family: "", fontFamily: "", weight: 0 });
  const hasCome = specimen.isReady && specimen.canRetry;
  if (hasCome && (last.fontFamily !== specimen.fontFamily || last.weight !== now.weight))
    setLast({ family: font.family, fontFamily: specimen.fontFamily, weight: now.weight });
  const stays = specimen.isLoading && !specimen.isMissing && last.family === font.family;
  const isLoading = specimen.isLoading && !stays;

  const style: CSSProperties = {
    fontFamily: stays ? last.fontFamily : specimen.fontFamily,
    fontSize: rem(now.size),
    fontWeight: stays ? last.weight : now.weight,
    ...(width && { fontStretch: `${now.width}%` }),
    letterSpacing: `${now.spacing}em`,
    lineHeight: multiline ? now.line : lineOf(sample.lang),
    textAlign: now.align,
    fontFeatureSettings: now.features.map((tag) => `"${tag}"`).join() || undefined,
  };
  const field = {
    "aria-label": labels.tester,
    lang: sample.lang,
    dir: sample.dir,
    value: text,
    placeholder: placeholder ?? start,
    spellCheck: false,
    autoComplete: "off",
    "data-loading": isLoading ? "" : undefined,
    style,
  };

  const dials: Partial<Record<FontTesterControl, ReactNode>> = {
    size: (
      <Dial
        label={labels.size}
        words={`${now.size} px`}
        value={now.size}
        min={12}
        max={160}
        step={1}
        onValueChange={(size) => change({ size })}
      />
    ),
    weight: weights.length > 1 && (
      <Dial
        label={labels.weight}
        words={`${labels.weightName(now.weight)} ${now.weight}`}
        // Fonts of several files have no weight between two of them.
        {...(font.variable
          ? { value: now.weight, min: weights[0] ?? 1, max: weights[weights.length - 1] ?? 1000 }
          : { value: weights.indexOf(now.weight), min: 0, max: weights.length - 1 })}
        step={1}
        onValueChange={(next) =>
          change({ weight: font.variable ? next : (weights[next] ?? now.weight) })
        }
      />
    ),
    width: width && (
      <Dial
        label={labels.width}
        words={`${now.width}%`}
        value={now.width}
        min={width.min}
        max={width.max}
        step={0.5}
        onValueChange={(width) => change({ width })}
      />
    ),
    spacing: (
      <Dial
        label={labels.spacing}
        words={`${now.spacing} em`}
        value={now.spacing}
        min={-0.1}
        max={0.5}
        step={0.01}
        onValueChange={(spacing) => change({ spacing })}
      />
    ),
    line: multiline && (
      <Dial
        label={labels.line}
        words={`${now.line}`}
        value={now.line}
        min={0.8}
        max={2.5}
        step={0.05}
        onValueChange={(line) => change({ line })}
      />
    ),
  };
  const hasDials = controls.some((name) => dials[name]);

  return (
    <div
      ref={ref}
      data-slot="font-tester"
      data-size={specimen.size}
      className={cn("@container min-w-0", className)}
      {...props}
    >
      <Failure specimen={specimen} />
      <div
        data-slot="font-tester-field"
        className="grid min-w-0 rounded-(--glowyx-font-specimen-radius,--theme(--radius-lg)) border border-input bg-background px-4 py-3 transition-shadow duration-150 has-[:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[:focus-visible]:ring-ring motion-reduce:transition-none forced-colors:has-[:focus-visible]:outline-2"
      >
        {multiline ? (
          <>
            {/* The same text once more gives the field its height, in browsers that can't do it by themselves. */}
            <span
              aria-hidden="true"
              data-slot="font-tester-copy"
              className="invisible col-start-1 row-start-1 whitespace-pre-wrap wrap-anywhere"
              style={style}
            >
              {text || field.placeholder}{" "}
            </span>
            <textarea
              {...field}
              rows={1}
              onChange={(event) => setText(event.target.value)}
              data-slot="font-tester-text"
              className={cn(
                textClasses,
                loadingClasses,
                typingClasses,
                "resize-none overflow-hidden wrap-anywhere",
              )}
            />
          </>
        ) : (
          <input
            type="text"
            {...field}
            // Firefox makes a field as high as its font asks for, so it would change with the font.
            style={{ ...style, height: `${lineOf(sample.lang)}em` }}
            onChange={(event) => setText(event.target.value)}
            data-slot="font-tester-text"
            className={cn(textClasses, loadingClasses, typingClasses, "text-ellipsis")}
          />
        )}
      </div>
      {hasDials && (
        <div
          data-slot="font-tester-dials"
          className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-x-8 gap-y-4"
        >
          {controls.map((name) => {
            const dial = dials[name];
            return dial ? <div key={name}>{dial}</div> : null;
          })}
        </div>
      )}
      <div
        data-slot="font-tester-choices"
        className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 empty:hidden"
      >
        {controls.includes("align") && (
          <SegmentedControl
            aria-label={labels.align}
            size="sm"
            value={now.align}
            onValueChange={(align) => change({ align })}
          >
            {(
              [
                ["start", TextAlignStartIcon],
                ["center", TextAlignCenterIcon],
                ["end", TextAlignEndIcon],
              ] as const
            ).map(([align, Icon]) => (
              <SegmentedControlItem key={align} value={align} aria-label={labels[align]}>
                <Icon
                  aria-hidden="true"
                  className={sample.dir === "rtl" ? "-scale-x-100" : undefined}
                />
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
        {controls.includes("features") && features.length > 0 && (
          <ToggleGroup
            aria-label={labels.features}
            multiple
            size="sm"
            variant="outline"
            value={now.features}
            onValueChange={(features) => change({ features })}
          >
            {features.map(({ tag, label }) => (
              <Toggle key={tag} value={tag}>
                {label}
              </Toggle>
            ))}
          </ToggleGroup>
        )}
      </div>
    </div>
  );
});

export interface FontSpecimenOwnProps extends Pick<FontPartOwnProps, "source" | "size" | "labels"> {
  /** An entry of Font List or System Fonts, or a font of your own. */
  font: WebFont;
  /** The level of the font's name. The headings of the parts are one below it. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | undefined;
  /** The parts that you want, in your order. Default: the name and all four. */
  children?: ReactNode | undefined;
}
export interface FontSpecimenProps
  extends FontSpecimenOwnProps,
    Omit<ComponentPropsWithoutRef<"article">, keyof FontSpecimenOwnProps> {}

/** The name of the font, large and in itself. */
function Name({ level }: { level: number }) {
  const specimen = useSpecimen({});
  const { font, fontFamily, isLoading, size, labels } = specimen;
  const about = labels.about(font);
  return (
    <header data-slot="font-specimen-header">
      {createElement(
        `h${level}`,
        {
          className: cn(
            "wrap-anywhere font-normal text-foreground",
            size === "lg"
              ? "text-5xl/tight @2xl:text-7xl/tight"
              : "text-4xl/tight @2xl:text-5xl/tight",
            loadingClasses,
          ),
          "data-slot": "font-specimen-name",
          "data-loading": isLoading ? "" : undefined,
          style: { fontFamily },
        },
        font.family,
      )}
      {about && (
        <p data-slot="font-specimen-about" className={cn(captionClasses, "mt-2")}>
          {about}
        </p>
      )}
    </header>
  );
}

/** Said once, and not by each part. */
const SharedFailure = () => <Failure specimen={{ ...useSpecimen({}), isTold: false }} />;

/** A page about one font. Around parts of its own choice, or by itself with all of them. */
export const FontSpecimen = forwardRef<HTMLElement, FontSpecimenProps>(function FontSpecimen(
  { font, source, size = "md", labels, headingLevel = 2, className, children, ...props },
  ref,
) {
  const shared = useMemo(
    () => ({ font, source, size, labels, isTold: true }),
    [font, source, size, labels],
  );
  return (
    <SpecimenContext.Provider value={shared}>
      <article
        ref={ref}
        data-slot="font-specimen"
        data-size={size}
        className={cn(
          "@container grid min-w-0",
          size === "lg"
            ? "gap-(--glowyx-font-specimen-gap,--spacing(14))"
            : "gap-(--glowyx-font-specimen-gap,--spacing(10))",
          className,
        )}
        {...props}
      >
        <SharedFailure />
        {children ?? <AllParts level={headingLevel} />}
      </article>
    </SpecimenContext.Provider>
  );
});

function AllParts({ level }: { level: number }) {
  const { labels } = useSpecimen({});
  const parts: [string, ReactNode][] = [
    [labels.tester, <FontTester key="tester" />],
    [labels.weights, <FontWeights key="weights" />],
    [labels.sizes, <FontWaterfall key="sizes" />],
    [labels.letters, <FontGlyphs key="letters" />],
  ];
  return (
    <>
      <Name level={level} />
      {parts.map(([title, part]) => (
        <section key={title} data-slot="font-specimen-section" className="min-w-0">
          {createElement(
            `h${level + 1}`,
            {
              className: "mb-4 font-medium text-foreground text-sm",
              "data-slot": "font-specimen-title",
            },
            title,
          )}
          {part}
        </section>
      ))}
    </>
  );
}
