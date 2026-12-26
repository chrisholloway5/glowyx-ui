"use client";

import { cn } from "cn";
import { type ForwardedRef, Fragment, forwardRef, type ReactNode, useId } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  dailyIntake,
  estimateEnergy,
  inPortion,
  markedPieces,
  type Nutrient,
  type NutritionAmount,
  type NutritionFigure,
  type NutritionValues,
  nutrients,
  readAmount,
  shareOf,
} from "../../lib/nutrition-table-values.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table.js";

export type { Nutrient, NutritionAmount, NutritionValues };

/** A vitamin, a mineral or anything else with an amount. */
export interface NutritionExtra {
  /** Tells it from the others when they change places. Default: its place. */
  id?: string | undefined;
  /** Its name, such as "Vitamin C". */
  label: string;
  /** How much of it is in 100 g or 100 ml. */
  value: NutritionAmount | null;
  /** Such as "mg" or "µg". */
  unit: string;
  /**
   * The share of the reference intake that is in 100 g or 100 ml, in percent. That of a portion or of the
   * prepared food is reckoned from it.
   */
  share?: number | undefined;
  /** How much of it is in 100 g or 100 ml of the prepared food. */
  prepared?: NutritionAmount | null | undefined;
  /** How much of it is in a portion, where that isn't reckoned. */
  portion?: NutritionAmount | null | undefined;
}

export interface NutritionPortion {
  /** How many grams or millilitres it has. */
  amount: number | string;
  /** The head of its column. The amount follows in brackets. Default "Per portion". */
  label?: string | undefined;
  /**
   * What is in it, where that can't be reckoned from the values by 100, such as muesli with milk. They
   * are written as they are.
   */
  values?: NutritionValues | undefined;
}

export interface NutritionPrepared {
  /** What is in 100 g or 100 ml of it. */
  values: NutritionValues;
  /** The head of its column. Default "Per 100 g, prepared". */
  label?: string | undefined;
}

/** The words that the table writes itself. */
export interface NutritionTableLabels {
  /** The caption. Default "Nutrition information". */
  caption: string;
  /** The head of the first column, for screen readers. Default "Nutrient". */
  nutrient: string;
  /** The names of the rows. Default "Energy", "Fat", "Saturates" and so on. */
  nutrients: Partial<Record<Nutrient, string>>;
  /** The name of a row below the one that it is a part of. Default "of which saturates". */
  ofWhich: (name: string, nutrient: Nutrient) => string;
  /** The head of the first figures. Default "Per 100 g". */
  hundred: (unit: "g" | "ml") => string;
  /** The head of the prepared food's figures. Default "Per 100 g, prepared". */
  prepared: (unit: "g" | "ml") => string;
  /** The head of the portion's figures. Default "Per portion". */
  portion: string;
  /** The head of the shares. Default "Reference intake". */
  intake: string;
  /** The sentence below that says what they are shares of. */
  intakeNote: (energy: { kj: string; kcal: string }) => string;
  /** What a screen reader reads for a share in a tile. Default "8% of the reference intake". */
  share: (percent: string) => string;
  /** The units. Default "g", "ml", "kJ" and "kcal". */
  units: Partial<Record<"g" | "ml" | "kJ" | "kcal", string>>;
  /** Where nothing is known. Default "Not given". */
  missing: string;
  /** What a screen reader reads where there is no reference intake. Default "None". */
  noIntake: string;
  /** What a screen reader reads for "<0.5 g". Default "less than 0.5 g". */
  lessThan: (amount: string) => string;
  /** What a screen reader reads for "≈ 1,521 kJ". Default "about 1,521 kJ". */
  about: (amount: string) => string;
  /** The sentence below when energy is worked out. Default "≈ Energy is worked out from the other values." */
  estimateNote: string;
}

const english = {
  caption: "Nutrition information",
  nutrient: "Nutrient",
  nutrients: {
    energy: "Energy",
    fat: "Fat",
    saturates: "Saturates",
    monounsaturates: "Monounsaturates",
    polyunsaturates: "Polyunsaturates",
    carbohydrate: "Carbohydrate",
    sugars: "Sugars",
    polyols: "Polyols",
    starch: "Starch",
    fibre: "Fibre",
    protein: "Protein",
    salt: "Salt",
  },
  ofWhich: (name) => `of which ${name.toLowerCase()}`,
  hundred: (unit) => `Per 100\u00a0${unit}`,
  prepared: (unit) => `Per 100\u00a0${unit}, prepared`,
  portion: "Per portion",
  intake: "Reference intake",
  intakeNote: ({ kj, kcal }) => `Reference intake of an average adult (${kj} / ${kcal}).`,
  share: (percent) => `${percent} of the reference intake`,
  units: { g: "g", ml: "ml", kJ: "kJ", kcal: "kcal" },
  missing: "Not given",
  noIntake: "None",
  lessThan: (amount) => `less than ${amount}`,
  about: (amount) => `about ${amount}`,
  estimateNote: "≈ Energy is worked out from the other values.",
} satisfies NutritionTableLabels;

/** The five that stand on the front of a pack. */
const front: readonly Nutrient[] = ["energy", "fat", "saturates", "sugars", "salt"];

export interface NutritionTableOwnProps {
  /** What is in 100 g or 100 ml: energy in kJ and kcal, everything else in grams. */
  values: NutritionValues;
  /** Whether that is by weight or by volume. Default `"g"`. */
  per?: "g" | "ml" | undefined;
  /** Adds what is in a portion, reckoned from the values by 100: of the prepared food, if you give it. */
  portion?: NutritionPortion | undefined;
  /** Adds what is in 100 g of the food once it is prepared. */
  prepared?: NutritionPrepared | undefined;
  /** Vitamins, minerals and what else you list, below the others. */
  extras?: readonly NutritionExtra[] | undefined;
  /**
   * Adds the share of an average adult's reference intake that is in the portion, or in 100 g without one.
   * Default `false`.
   */
  intake?: boolean | undefined;
  /** Which rows there are, and in which order. Default: all that have a value, or five as tiles. */
  rows?: readonly Nutrient[] | undefined;
  /** Works out energy from the other values where it is missing, and marks it. Default `false`. */
  estimate?: boolean | undefined;
  /** All figures in a table, or those of the portion as tiles. Default `"table"`. */
  variant?: "table" | "tiles" | undefined;
  /** Rows of 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What the figures are about. Default "Nutrition information". */
  caption?: ReactNode | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<NutritionTableLabels> | undefined;
  /** What else belongs below, such as where the salt comes from. */
  children?: ReactNode | undefined;
}

export type NutritionTableProps = NutritionTableOwnProps &
  Omit<PartProps<"div">, keyof NutritionTableOwnProps>;

/** One amount: "7.2 g", "<0.5 g". What an eye reads as a sign is a word for a screen reader. */
interface Written {
  text: string;
  spoken: string;
}

/** Kilojoules stand above kilocalories: beside each other they would break at any place on a phone. */
function Amount({ written }: { written: readonly Written[] }) {
  return written.map(({ text, spoken }, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: kilojoules and kilocalories stay in their places
    <Fragment key={index}>
      {index > 0 && " "}
      <span data-slot="nutrition-amount" className="relative block whitespace-nowrap">
        <bdi aria-hidden={text === spoken ? undefined : true} suppressHydrationWarning>
          {text}
        </bdi>
        {text !== spoken && (
          <span data-slot="nutrition-amount-spoken" className="sr-only" suppressHydrationWarning>
            {spoken}
          </span>
        )}
      </span>
    </Fragment>
  ));
}

interface Column {
  id: "hundred" | "prepared" | "portion";
  head: string;
  /** Stands in brackets behind the head. */
  amount?: string | undefined;
  values: NutritionValues;
  /** How many grams, where the figures are reckoned. */
  grams?: number | undefined;
  extra: (extra: NutritionExtra) => NutritionFigure | null;
}

interface Row {
  key: string;
  name: string;
  /** What it is a part of. */
  within?: string | undefined;
  isEnergy: boolean;
  /** Its amounts in each column, one or both units of energy. `null` where nothing is known. */
  cells: readonly (readonly Written[] | null)[];
  share: Written | null;
}

interface TilesProps {
  size: "sm" | "md";
  title: ReactNode;
  head: ReactNode;
  lines: readonly Row[];
  /** What a screen reader reads for a share. Without it there are none. */
  shareOf: ((percent: string) => string) | undefined;
  missing: ReactNode;
}

/** The figures of the last column, each in a frame of its own. */
function Tiles({ size, title, head, lines, shareOf, missing }: TilesProps) {
  const captionId = useId();
  const isSmall = size === "sm";
  const count = lines.length;
  // All in one row where there is room, and rows of two or three elsewhere, so that none is left alone.
  const width = cn(
    "flex-[1_1_40%]",
    count !== 2 && count !== 4 && "@min-[15rem]/nutrition-table:flex-[1_1_30%]",
    isSmall ? "@min-[22rem]/nutrition-table:basis-0" : "@min-[28rem]/nutrition-table:basis-0",
    count > 5 && "@min-[28rem]/nutrition-table:basis-[22%]",
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for controls
    <div
      role="group"
      aria-labelledby={captionId}
      data-slot="nutrition-tiles-group"
      className="flex flex-col gap-2"
    >
      <p
        id={captionId}
        data-slot="nutrition-tiles-caption"
        className={isSmall ? "text-xs" : "text-sm"}
      >
        <span data-slot="nutrition-tiles-title" className="font-medium">
          {title}
        </span>{" "}
        <span data-slot="nutrition-tiles-head" className="text-muted-foreground">
          {head}
        </span>
      </p>
      <dl
        data-slot="nutrition-tiles"
        className={cn(
          "flex flex-wrap",
          isSmall
            ? "gap-(--glowyx-nutrition-table-tile-gap,--spacing(1.5))"
            : "gap-(--glowyx-nutrition-table-tile-gap,--spacing(2))",
        )}
      >
        {lines.map(({ key, name, cells, share }) => {
          const cell = cells[cells.length - 1];
          return (
            <div
              key={key}
              data-slot="nutrition-tile"
              className={cn(
                "flex min-w-0 flex-col items-center border border-border text-center",
                isSmall
                  ? "rounded-(--glowyx-nutrition-table-tile-radius,--theme(--radius-md)) px-1 py-2 text-xs"
                  : "rounded-(--glowyx-nutrition-table-tile-radius,--theme(--radius-lg)) px-1.5 py-3 text-sm",
                width,
              )}
            >
              <dt
                data-slot="nutrition-tile-name"
                className="max-w-full text-muted-foreground wrap-anywhere"
              >
                {name}
              </dt>
              <dd
                data-slot="nutrition-tile-figure"
                className={cn("font-semibold tabular-nums", isSmall ? "text-sm" : "text-base")}
              >
                {cell ? <Amount written={cell} /> : missing}
              </dd>
              {shareOf && share && (
                <dd
                  data-slot="nutrition-tile-share"
                  className="mt-auto text-muted-foreground tabular-nums"
                >
                  <Amount written={[{ text: share.text, spoken: shareOf(share.spoken) }]} />
                </dd>
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/**
 * What is in a food, in the order and with the names of the European Union's food label. It says what is
 * in it and judges nothing.
 */
export const NutritionTable = forwardRef<HTMLElement, NutritionTableProps>(function NutritionTable(
  {
    values,
    per = "g",
    portion,
    prepared,
    extras = [],
    intake = false,
    rows,
    estimate = false,
    variant = "table",
    size = "md",
    caption,
    locale: localeProp,
    labels,
    children,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(localeProp);
  const words = { ...english, ...labels };
  const units = { ...english.units, ...labels?.units };
  const names = { ...english.nutrients, ...labels?.nutrients };

  const number = (amount: number, [least, most]: readonly [number, number] = [0, 6]) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: least,
      maximumFractionDigits: most,
    }).format(amount);
  const write = (figure: NutritionFigure, unit: string, isAbout = false): Written => {
    if (figure.words !== undefined) return { text: figure.words, spoken: figure.words };
    // A space that doesn't break, or a figure would stand without its unit.
    const text = `${number(figure.amount, figure.digits)}\u00a0${unit}`;
    if (figure.less) return { text: `<${text}`, spoken: words.lessThan(text) };
    return isAbout ? { text: `≈\u00a0${text}`, spoken: words.about(text) } : { text, spoken: text };
  };

  const grams = Number(portion?.amount);
  const base = prepared ?? { values };
  const columns: Column[] = [
    { id: "hundred", head: words.hundred(per), values, extra: ({ value }) => readAmount(value) },
  ];
  if (prepared) {
    columns.push({
      id: "prepared",
      head: prepared.label ?? words.prepared(per),
      values: prepared.values,
      extra: (extra) => readAmount(extra.prepared),
    });
  }
  if (portion && grams > 0) {
    columns.push({
      id: "portion",
      head: portion.label ?? words.portion,
      amount: `${number(grams)}\u00a0${units[per]}`,
      values: portion.values ?? base.values,
      grams: portion.values ? undefined : grams,
      extra: (extra) => {
        if (extra.portion !== undefined) return readAmount(extra.portion);
        // With milk to it, or whatever else made you give the values, nobody can reckon it.
        const figure = portion.values ? null : readAmount(prepared ? extra.prepared : extra.value);
        return figure && inPortion(figure, grams, "extra");
      },
    });
  }
  // The shares are those of the last one: the portion, if there is one.
  const last = columns[columns.length - 1] as Column;

  /** The figures of one row in one column. More than one for energy, which has two units. */
  const figuresOf = (column: Column, nutrient: Nutrient) => {
    const keys = nutrient === "energy" ? (["energyKj", "energyKcal"] as const) : [nutrient];
    const reckoned = nutrient === "energy" && estimate ? estimateEnergy(column.values) : null;
    return keys.flatMap((key) => {
      const given = readAmount(column.values[key]);
      const worked = reckoned?.[key as keyof typeof reckoned];
      const figure = given ?? readAmount(worked);
      if (!figure) return [];
      const unit = key === "energyKj" ? units.kJ : key === "energyKcal" ? units.kcal : units.g;
      return {
        key,
        unit,
        isAbout: !given,
        figure: column.grams ? inPortion(figure, column.grams, key) : figure,
      };
    });
  };
  const writeShare = (share: ReturnType<typeof shareOf>): Written | null => {
    if (!share) return null;
    const text = new Intl.NumberFormat(locale, { style: "percent" }).format(share.percent / 100);
    return share.less ? { text: `<${text}`, spoken: words.lessThan(text) } : { text, spoken: text };
  };
  const isGiven = (nutrient: Nutrient) =>
    columns.some((column) =>
      nutrient === "energy"
        ? column.values.energyKj !== undefined ||
          column.values.energyKcal !== undefined ||
          figuresOf(column, nutrient).length > 0
        : column.values[nutrient] !== undefined,
    );

  /** The share by 100 that was given for a vitamin, for the figure in the last column. */
  const shareIn = (extra: NutritionExtra): NutritionFigure | null => {
    const share = readAmount(extra.share);
    if (!share) return null;
    const isReckoned = last.grams !== undefined && extra.portion === undefined;
    const times = isReckoned ? (last.grams as number) / 100 : 1;
    if (last.id === "hundred" || (isReckoned && !prepared)) {
      return { ...share, amount: share.amount * times };
    }
    // Prepared, or with milk to it, it is another food: twice as much in it is twice the share.
    const value = readAmount(extra.value);
    const there = isReckoned ? readAmount(extra.prepared) : last.extra(extra);
    if (!there || there.words !== undefined || !value?.amount || value.less) return null;
    const amount = ((share.amount * there.amount) / value.amount) * times;
    return { amount, digits: share.digits, less: there.less };
  };

  const isTiles = variant === "tiles";
  const all = nutrients.map(([nutrient]) => nutrient);
  const shown = (rows ?? (isTiles ? front : all)).filter(isGiven);
  const figures = shown.map((nutrient) => columns.map((column) => figuresOf(column, nutrient)));
  const isEstimated = figures.flat(2).some(({ isAbout }) => isAbout);
  const lines: Row[] = shown.map((nutrient, index) => {
    const cells = figures[index] ?? [];
    const [figure] = cells[cells.length - 1] ?? [];
    const partOf = nutrients.find(([each]) => each === nutrient)?.[1];
    // Without the row it is a part of, "of which" would be of nothing.
    const isPart = !isTiles && partOf && shown.slice(0, index).includes(partOf);
    return {
      key: nutrient,
      name: isPart ? words.ofWhich(names[nutrient], nutrient) : names[nutrient],
      within: isPart ? names[partOf] : undefined,
      isEnergy: nutrient === "energy",
      cells: cells.map((cell) =>
        cell.length > 0 ? cell.map((one) => write(one.figure, one.unit, one.isAbout)) : null,
      ),
      share: writeShare(shareOf(figure?.figure ?? null, dailyIntake[figure?.key ?? ""])),
    };
  });
  for (const [index, extra] of extras.entries()) {
    lines.push({
      key: `extra ${extra.id ?? index}`,
      name: extra.label,
      isEnergy: false,
      cells: columns.map((column) => {
        const figure = column.extra(extra);
        return figure && [write(figure, extra.unit)];
      }),
      share: writeShare(shareOf(shareIn(extra), 100)),
    });
  }

  const title = caption ?? words.caption;
  const missing = (
    <span data-slot="nutrition-missing" className="text-muted-foreground">
      {words.missing}
    </span>
  );
  const heading = (column: Column) => (
    <>
      <bdi>{column.head}</bdi>
      {column.amount && (
        <>
          {" "}
          <span data-slot="nutrition-table-portion" className="whitespace-nowrap font-normal">
            (<bdi suppressHydrationWarning>{column.amount}</bdi>)
          </span>
        </>
      )}
    </>
  );
  return usePart(
    "div",
    "nutrition-table",
    "@container/nutrition-table relative flex w-full min-w-0 flex-col gap-3 [contain-intrinsic-inline-size:min(16rem,75vw)]",
    {
      ...props,
      children: (
        <>
          {isTiles ? (
            <Tiles
              size={size}
              title={title}
              head={heading(last)}
              lines={lines}
              shareOf={intake ? words.share : undefined}
              missing={missing}
            />
          ) : (
            // The shadow of the first column reaches a pixel below the last row, and the box would scroll.
            <Table size={size} containerClassName="pb-px">
              <TableCaption>{title}</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" pin="start" className="align-bottom">
                    <span data-slot="nutrition-table-corner" className="relative">
                      <span data-slot="nutrition-table-nutrient" className="sr-only">
                        {words.nutrient}
                      </span>
                    </span>
                  </TableHead>
                  {columns.map((column) => (
                    <TableHead
                      key={column.id}
                      scope="col"
                      numeric
                      className="whitespace-normal py-1.5 align-bottom"
                    >
                      {heading(column)}
                    </TableHead>
                  ))}
                  {intake && (
                    <TableHead
                      scope="col"
                      numeric
                      className="whitespace-normal py-1.5 align-bottom"
                    >
                      {words.intake}{" "}
                      <span
                        data-slot="nutrition-table-portion"
                        className="whitespace-nowrap font-normal"
                      >
                        (
                        <bdi suppressHydrationWarning>
                          {last.amount ?? `${number(100)}\u00a0${units[per]}`}
                        </bdi>
                        )
                      </span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map(({ key, name, within, isEnergy, cells, share }) => (
                  <TableRow key={key} data-nutrient={key}>
                    <TableHead
                      scope="row"
                      pin="start"
                      className={cn(
                        "min-w-24 whitespace-normal py-1.5",
                        within === undefined ? "text-foreground" : "ps-7 font-normal",
                      )}
                    >
                      <span data-slot="nutrition-table-name" className="relative">
                        {within !== undefined && (
                          <>
                            <span data-slot="nutrition-table-within" className="sr-only">
                              {`${within},`}
                            </span>{" "}
                          </>
                        )}
                        {name}
                      </span>
                    </TableHead>
                    {cells.map((cell, index) => (
                      <TableCell
                        key={columns[index]?.id}
                        numeric
                        className={cn(
                          within !== undefined && "text-muted-foreground",
                          isEnergy && "font-medium",
                        )}
                      >
                        {cell ? <Amount written={cell} /> : missing}
                      </TableCell>
                    ))}
                    {intake && (
                      <TableCell numeric className="text-muted-foreground">
                        <Amount written={[share ?? { text: "–", spoken: words.noIntake }]} />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {isEstimated && (
            <p data-slot="nutrition-table-note" className="text-muted-foreground text-xs">
              {words.estimateNote}
            </p>
          )}
          {intake && (
            <p
              data-slot="nutrition-table-note"
              className="text-muted-foreground text-xs"
              suppressHydrationWarning
            >
              {words.intakeNote({
                kj: `${number(dailyIntake.energyKj)}\u00a0${units.kJ}`,
                kcal: `${number(dailyIntake.energyKcal)}\u00a0${units.kcal}`,
              })}
            </p>
          )}
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

/** One ingredient, with what it is made of itself. */
export interface Ingredient {
  name: string;
  /** How much of the food it is, in percent: 48, or "<2" for less than two. */
  percent?: number | string | undefined;
  /** Whether people can be allergic to it: then it is bold, and named again in words. */
  allergen?: boolean | undefined;
  /** What it is made of. Stands behind it in brackets. */
  items?: readonly Ingredient[] | undefined;
}

/** The words that the list writes itself. */
export interface IngredientListLabels {
  /** Default "Ingredients". */
  title: string;
  /** What stands between two ingredients. Default ", ". */
  separator: string;
  /** Default "Contains: milk, wheat." */
  contains: (names: readonly string[]) => string;
  /** Default "May contain: nuts." */
  mayContain: (names: readonly string[]) => string;
}

const englishList: IngredientListLabels = {
  title: "Ingredients",
  separator: ", ",
  contains: (names) => `Contains: ${names.join(", ")}.`,
  mayContain: (names) => `May contain: ${names.join(", ")}.`,
};

export interface IngredientListOwnProps {
  /** The ingredients, the largest first, or a text with its allergens between two stars: `"**wheat** flour"`. */
  items: readonly Ingredient[] | string;
  /**
   * The allergens in a sentence of its own below. Without it the marked ones are read by screen readers
   * alone, which don't hear what is bold.
   */
  contains?: readonly string[] | undefined;
  /** What may be in it by chance. */
  mayContain?: readonly string[] | undefined;
  /** What stands above. `null` for nothing. Default "Ingredients". */
  title?: ReactNode | undefined;
  /** The level of the title as a heading. `null` makes it plain text. Default `null`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | null | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<IngredientListLabels> | undefined;
}

export type IngredientListProps = IngredientListOwnProps &
  Omit<PartProps<"div">, keyof IngredientListOwnProps | "children">;

const strong = (text: string, key?: number) => (
  <strong key={key} data-slot="ingredient-allergen" className="font-semibold text-foreground">
    {text}
  </strong>
);

/** The names of all that are marked, each once. */
function allergensOf(items: readonly Ingredient[] | string): string[] {
  const names =
    typeof items === "string"
      ? markedPieces(items).flatMap(({ text, isMarked }) => (isMarked ? [text] : []))
      : items.flatMap(({ name, allergen, items: parts = [] }) => [
          ...(allergen ? [name] : []),
          ...allergensOf(parts),
        ]);
  return names.filter(
    (name, at) => names.findIndex((each) => each.toLowerCase() === name.toLowerCase()) === at,
  );
}

/** What a food is made of, with its allergens in bold and in words. */
export const IngredientList = forwardRef<HTMLElement, IngredientListProps>(function IngredientList(
  { items, contains, mayContain, title, headingLevel = null, locale: localeProp, labels, ...props },
  ref,
) {
  const locale = useFormatLocale(localeProp);
  const words = { ...englishList, ...labels };
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 });
  /** With a space before it. "<2" is a limit, and what is no number stands as it is. */
  const writePercent = (given: number | string | undefined) => {
    const figure = readAmount(given);
    if (!figure) return "";
    const text = figure.words ?? percent.format(figure.amount / 100);
    return figure.less ? ` <${text}` : ` ${text}`;
  };
  const listOf = (all: readonly Ingredient[]): ReactNode =>
    all.map((one, index) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: two may have one name, and none has a state
      <Fragment key={index}>
        {index > 0 && words.separator}
        <bdi>{one.allergen ? strong(one.name) : one.name}</bdi>
        {writePercent(one.percent) && (
          <span
            data-slot="ingredient-percent"
            className="whitespace-nowrap"
            suppressHydrationWarning
          >
            {writePercent(one.percent)}
          </span>
        )}
        {one.items && one.items.length > 0 && <> ({listOf(one.items)})</>}
      </Fragment>
    ));

  const heard = contains ?? allergensOf(items);
  const Title = headingLevel === null ? "p" : (`h${headingLevel}` as const);
  const isTitled = title !== null && title !== "" && typeof title !== "boolean";
  return usePart(
    "div",
    "ingredient-list",
    "relative flex max-w-[65ch] min-w-0 flex-col gap-1.5 text-muted-foreground text-sm/6",
    {
      ...props,
      children: (
        <>
          {isTitled && (
            <Title data-slot="ingredient-list-title" className="font-medium text-foreground">
              {title ?? words.title}
            </Title>
          )}
          <p data-slot="ingredient-list-items" className="wrap-anywhere">
            {typeof items === "string"
              ? markedPieces(items).map(({ text, isMarked }, index) =>
                  isMarked ? strong(text, index) : text,
                )
              : listOf(items)}
          </p>
          {heard.length > 0 && (
            <p
              data-slot="ingredient-list-contains"
              className={contains ? "font-medium text-foreground wrap-anywhere" : "sr-only"}
            >
              {words.contains(heard)}
            </p>
          )}
          {mayContain && mayContain.length > 0 && (
            <p data-slot="ingredient-list-may-contain" className="wrap-anywhere">
              {words.mayContain(mayContain)}
            </p>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
