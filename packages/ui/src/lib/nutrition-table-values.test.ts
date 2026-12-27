import { describe, expect, it } from "vitest";
import {
  estimateEnergy,
  inPortion,
  markedPieces,
  type NutritionAmount,
  type NutritionFigure,
  readAmount,
  roundTo,
  shareOf,
} from "./nutrition-table-values.js";

const read = (given: NutritionAmount) => readAmount(given) as NutritionFigure;
/** An amount as it would stand on a label. */
const write = ({ amount, digits: [least, most], less, words }: NutritionFigure) =>
  words ??
  `${less ? "<" : ""}${amount.toLocaleString("en", {
    minimumFractionDigits: least,
    maximumFractionDigits: most,
  })}`;
const portion = (given: NutritionAmount, grams: number, kind = "fat") =>
  write(inPortion(read(given), grams, kind));

describe("readAmount", () => {
  it("reads numbers, decimals, limits and words", () => {
    expect(write(read(7.2))).toBe("7.2");
    expect(write(read(0.1 + 0.2))).toBe("0.3");
    expect(write(read("7.20"))).toBe("7.20");
    expect(write(read("< 0.5"))).toBe("<0.5");
    expect(write(read("trace"))).toBe("trace");
    expect(write(read(0))).toBe("0");
  });

  it("has nothing for what isn't there, and zero isn't nothing", () => {
    for (const given of [null, undefined, "", " ", Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(readAmount(given)).toBeNull();
    }
    expect(readAmount("0")).toMatchObject({ amount: 0 });
  });
});

describe("inPortion", () => {
  it("rounds by size", () => {
    expect(portion("58.7", 45)).toBe("26");
    expect(portion("7.2", 45)).toBe("3.2");
    expect(portion("10.8", 45)).toBe("4.9");
    expect(portion("22.13", 45)).toBe("10");
    expect(portion(1549, 45, "energyKj")).toBe("697");
    expect(portion("4.2", 45, "energyKcal")).toBe("2");
  });

  it("gives salt two digits below a gram", () => {
    expect(portion("1.25", 30, "salt")).toBe("0.38");
    expect(portion("4.1", 30, "salt")).toBe("1.2");
    expect(portion("0.02", 30, "salt")).toBe("0.01");
  });

  it("rounds a half up where a float is a hair below it", () => {
    expect(portion("3.35", 30, "salt")).toBe("1");
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(portion("0.335", 100, "salt")).toBe("0.34");
  });

  it("doesn't call a little nothing", () => {
    expect(portion("0.1", 30)).toBe("<0.1");
    expect(portion("0.01", 10, "salt")).toBe("<0.01");
    expect(portion("0", 30)).toBe("0");
  });

  it("keeps a limit in a smaller portion, and moves it up in a larger one", () => {
    expect(portion("<0.5", 30)).toBe("<0.5");
    expect(portion("<0.5", 330)).toBe("<1.7");
    expect(portion("<0.1", 330)).toBe("<0.4");
    expect(portion("trace", 330)).toBe("trace");
  });

  it("keeps two figures of a vitamin", () => {
    expect(portion("2.5", 30, "extra")).toBe("0.75");
    expect(portion("0.21", 30, "extra")).toBe("0.063");
    expect(portion("32", 100, "extra")).toBe("32");
    expect(portion("9.96", 100, "extra")).toBe("10");
    expect(portion(0, 100, "extra")).toBe("0");
  });
});

describe("shareOf", () => {
  const share = (given: NutritionAmount, daily: number | undefined) =>
    shareOf(readAmount(given), daily);

  it("is a whole percent of a day", () => {
    expect(share("697", 8400)).toEqual({ percent: 8, less: false });
    expect(share("69.7", 70)).toEqual({ percent: 100, less: false });
    expect(share("131", 70)).toEqual({ percent: 187, less: false });
  });

  it("says less than one where there is a little, and rounds a limit up", () => {
    expect(share("0.1", 70)).toEqual({ percent: 1, less: true });
    expect(share("0", 70)).toEqual({ percent: 0, less: false });
    expect(share("<0.5", 70)).toEqual({ percent: 1, less: true });
    expect(share("<0.5", 20)).toEqual({ percent: 3, less: true });
  });

  it("has nothing to say of words, and where there is no intake to compare", () => {
    expect(share("trace", 70)).toBeNull();
    expect(share("8.9", undefined)).toBeNull();
    expect(shareOf(null, 70)).toBeNull();
  });
});

describe("estimateEnergy", () => {
  it("reckons with the factors of the European Union", () => {
    expect(estimateEnergy({ fat: 7, carbohydrate: 59, fibre: 9, protein: 11 })).toEqual({
      energyKj: 1521,
      energyKcal: 361,
    });
    // Polyols are a part of the carbohydrate, and have less.
    expect(estimateEnergy({ fat: 0, carbohydrate: 98, polyols: 98, protein: 0 })).toEqual({
      energyKj: 980,
      energyKcal: 235,
    });
  });

  it("doesn't guess where one of them isn't known", () => {
    expect(estimateEnergy({ fat: 7, protein: 11 })).toBeNull();
    expect(estimateEnergy({ fat: null, carbohydrate: 59, protein: 11 })).toBeNull();
    expect(estimateEnergy({ fat: "trace", carbohydrate: 59, protein: 11 })).toBeNull();
  });
});

describe("markedPieces", () => {
  it("finds the marked words, and leaves a lonely mark alone", () => {
    expect(markedPieces("Oats, **wheat** flour, skimmed **milk**")).toEqual([
      { text: "Oats, ", isMarked: false },
      { text: "wheat", isMarked: true },
      { text: " flour, skimmed ", isMarked: false },
      { text: "milk", isMarked: true },
    ]);
    expect(markedPieces("Oats ** and <b>wheat</b>")).toEqual([
      { text: "Oats ** and <b>wheat</b>", isMarked: false },
    ]);
    expect(markedPieces("")).toEqual([]);
  });
});
