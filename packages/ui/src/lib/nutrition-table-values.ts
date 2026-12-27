/** A number, a decimal such as "7.20", or words of yours: "<0.5", "trace". */
export type NutritionAmount = number | string;

/** What a label lists, in the order of the European one. */
export type Nutrient =
  | "energy"
  | "fat"
  | "saturates"
  | "monounsaturates"
  | "polyunsaturates"
  | "carbohydrate"
  | "sugars"
  | "polyols"
  | "starch"
  | "fibre"
  | "protein"
  | "salt";

/**
 * What is in 100 g or 100 ml: energy in kJ and kcal, everything else in grams. What is left out has no
 * row, and `null` reads "Not given".
 */
export type NutritionValues = {
  [key in "energyKj" | "energyKcal" | Exclude<Nutrient, "energy">]?:
    | NutritionAmount
    | null
    | undefined;
};

/** The order of the rows, and what each is a part of. */
export const nutrients: readonly (readonly [nutrient: Nutrient, partOf?: Nutrient])[] = [
  ["energy"],
  ["fat"],
  ["saturates", "fat"],
  ["monounsaturates", "fat"],
  ["polyunsaturates", "fat"],
  ["carbohydrate"],
  ["sugars", "carbohydrate"],
  ["polyols", "carbohydrate"],
  ["starch", "carbohydrate"],
  ["fibre"],
  ["protein"],
  ["salt"],
];

/** What an average adult takes in on a day, as the European Union has it. In kJ, kcal and grams. */
export const dailyIntake: Readonly<
  Record<string, number> & Record<"energyKj" | "energyKcal", number>
> = {
  energyKj: 8400,
  energyKcal: 2000,
  fat: 70,
  saturates: 20,
  carbohydrate: 260,
  sugars: 90,
  protein: 50,
  salt: 6,
};

/** An amount that has been read: a number, or words that stay as they are. */
export interface NutritionFigure {
  amount: number;
  /** How many digits after the point it is written with, at least and at most. */
  digits: readonly [least: number, most: number];
  /** Whether it is less than that. */
  less?: boolean | undefined;
  /** What was given in place of a number. */
  words?: string | undefined;
}

/** Reads what was given. `null` for nothing. */
export function readAmount(given: NutritionAmount | null | undefined): NutritionFigure | null {
  if (given === null || given === undefined || String(given).trim() === "") return null;
  if (typeof given === "number") {
    // A float such as 0.1 + 0.2 isn't written with all of its digits. A text is: "7.0" too.
    return Number.isFinite(given) ? { amount: given, digits: [0, 6] } : null;
  }
  const text = given.trim();
  const [, less, number, fraction = ""] = /^(<)?\s*(-?\d+(?:\.(\d+))?)$/.exec(text) ?? [];
  if (number === undefined) return { amount: 0, digits: [0, 0], words: text };
  const digits = Math.min(fraction.length, 20);
  return { amount: Number(number), digits: [digits, digits], less: less !== undefined };
}

/** Rounds half up, also where a float lies a hair below the half: 1.005 to two digits is 1.01. */
export const roundTo = (amount: number, digits: number) =>
  Math.round(Number((amount * 10 ** digits).toPrecision(12))) / 10 ** digits;

/**
 * How many digits people read: whole numbers of energy and from 10 up, one digit below, and two for less
 * than a gram of salt. Vitamins keep two figures, whatever their size.
 */
function digitsOf(amount: number, kind: string): number {
  if (kind === "energyKj" || kind === "energyKcal") return 0;
  if (kind === "extra") {
    if (amount <= 0 || amount >= 10) return 0;
    return Math.min(1 - Math.floor(Math.log10(amount)), 6);
  }
  if (kind === "salt") return amount < 1 ? 2 : 1;
  return amount < 10 ? 1 : 0;
}

/**
 * What is in a portion of so many grams, rounded. "Less than 0.5" holds for a smaller portion too, and
 * grows with a larger one. What would be rounded to nothing is less than the smallest step.
 */
export function inPortion(figure: NutritionFigure, grams: number, kind: string): NutritionFigure {
  if (figure.words !== undefined) return figure;
  if (figure.less && grams <= 100) return figure;
  const exact = (figure.amount * grams) / 100;
  let digits = digitsOf(exact, kind);
  // 9.96 is 10, and not 10.0.
  digits = Math.min(digits, digitsOf(roundTo(exact, digits), kind));
  // Rounded up where it is a limit: less than 0.33 isn't less than 0.3.
  const amount = figure.less
    ? Math.ceil(roundTo(exact * 10 ** digits, 6)) / 10 ** digits
    : roundTo(exact, digits);
  if (amount === 0 && exact > 0) {
    return { amount: 1 / 10 ** digits, digits: [0, digits], less: true };
  }
  return { amount, digits: [0, digits], less: figure.less };
}

/** Its share of a day in whole percent. `null` where there is nothing to compare it with. */
export function shareOf(figure: NutritionFigure | null, daily: number | undefined) {
  if (!figure || figure.words !== undefined || !daily) return null;
  const exact = (figure.amount / daily) * 100;
  const percent = figure.less ? Math.ceil(roundTo(exact, 6)) : roundTo(exact, 0);
  if (percent === 0 && exact > 0) return { percent: 1, less: true };
  return { percent, less: figure.less === true && percent > 0 };
}

/** A gram of each in kJ and in kcal, as the European Union reckons. */
const energyOf: readonly (readonly [keyof NutritionValues, kj: number, kcal: number])[] = [
  ["fat", 37, 9],
  ["carbohydrate", 17, 4],
  // They are in the carbohydrate, and have less.
  ["polyols", 10 - 17, 2.4 - 4],
  ["fibre", 8, 2],
  ["protein", 17, 4],
];

/** The energy of these values. `null` unless fat, carbohydrate and protein are numbers. */
export function estimateEnergy(values: NutritionValues) {
  let [kj, kcal] = [0, 0];
  for (const [key, inKj, inKcal] of energyOf) {
    const figure = readAmount(values[key]);
    const isKnown = figure !== null && figure.words === undefined;
    if (!isKnown && (key === "polyols" || key === "fibre")) continue;
    if (!isKnown) return null;
    kj += figure.amount * inKj;
    kcal += figure.amount * inKcal;
  }
  return { energyKj: roundTo(kj, 0), energyKcal: roundTo(kcal, 0) };
}

/** A text with **marked** words, in pieces. A mark that has no partner stays as it is. */
export function markedPieces(text: string): readonly { text: string; isMarked: boolean }[] {
  return text
    .split(/\*\*([^*]+)\*\*/)
    .map((piece, index) => ({ text: piece, isMarked: index % 2 === 1 }))
    .filter((piece) => piece.text !== "");
}
