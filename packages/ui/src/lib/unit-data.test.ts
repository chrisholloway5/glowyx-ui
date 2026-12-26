import { describe, expect, it } from "vitest";
import { convertUnit, formatUnit, type UnitDefinition, unitLabel, unitSets } from "./unit-data.js";

type SetName = keyof typeof unitSets;
const setNames = Object.keys(unitSets) as SetName[];
const unit = (set: SetName, value: string): UnitDefinition => {
  const found = (unitSets[set] as readonly UnitDefinition[]).find((each) => each.value === value);
  if (!found) throw new Error(`${set} has no ${value}`);
  return found;
};
const convert = (set: SetName, amount: number, from: string, to: string) =>
  convertUnit(amount, unit(set, from), unit(set, to));

describe("unitSets", () => {
  it.each(setNames)("%s begins with its base and has each unit once", (name) => {
    const set: readonly UnitDefinition[] = unitSets[name];
    expect(set[0]?.factor ?? 1).toBe(1);
    expect(set[0]?.offset ?? 0).toBe(0);
    expect(new Set(set.map(({ value }) => value)).size).toBe(set.length);
  });

  it.each(setNames)("%s has a short and a long name for each unit", (name) => {
    for (const each of unitSets[name] as readonly UnitDefinition[]) {
      expect(unitLabel(each, 2, "en-US", "long")).toMatch(/\p{L}{3}/u);
      expect(unitLabel(each, 2, "en-US", "short")).not.toBe("");
    }
  });
});

describe("convertUnit", () => {
  it.each(setNames)("%s goes there and back", (name) => {
    const set: readonly UnitDefinition[] = unitSets[name];
    for (const from of set) {
      for (const to of set) {
        for (const amount of [0, 1, -40, 1234.5]) {
          const back = convertUnit(convertUnit(amount, from, to), to, from);
          expect(Math.abs(back - amount)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(amount)));
        }
      }
    }
  });

  it.each<[SetName, number, string, string, number]>([
    ["mass", 0.1, "kg", "g", 100],
    ["mass", 1, "lb", "kg", 0.45359237],
    ["mass", 1, "st", "lb", 14],
    ["mass", 1, "lb", "oz", 16],
    ["length", 5, "ft", "m", 1.524],
    ["length", 1, "mi", "yd", 1760],
    ["length", 0.3, "m", "cm", 30],
    ["area", 1, "ha", "m2", 10_000],
    ["area", 1, "acre", "ft2", 43_560],
    ["volume", 1, "gal", "fl-oz", 128],
    ["volume", 1, "m3", "l", 1000],
    ["storage", 1.5, "GB", "MB", 1500],
    ["storageBinary", 1, "GiB", "MiB", 1024],
    ["duration", 1, "wk", "h", 168],
    ["temperature", 0, "C", "F", 32],
    ["temperature", 100, "C", "F", 212],
    ["temperature", -40, "F", "C", -40],
    ["temperature", 0, "F", "C", -17.7777777778],
    ["temperature", 0, "K", "C", -273.15],
    ["temperature", -459.67, "F", "K", 0],
  ])("%s: %d %s in %s", (set, amount, from, to, expected) => {
    expect(convert(set, amount, from, to)).toBe(expected);
  });

  it("leaves an amount alone that stays in its unit", () => {
    expect(convert("mass", 0.1 + 0.2, "kg", "kg")).toBe(0.1 + 0.2);
    expect(convertUnit(3, { value: "box" }, { value: "crate", factor: 12 })).toBe(0.25);
    expect(convert("mass", Number.NaN, "kg", "g")).toBeNaN();
  });
});

describe("unitLabel", () => {
  it("has the words of each language, for one and for several", () => {
    const kg = unit("mass", "kg");
    expect(unitLabel(kg, 1, "en-US")).toBe("kilogram");
    expect(unitLabel(kg, 2.5, "en-US")).toBe("kilograms");
    expect(unitLabel(kg, 2, "de")).toBe("Kilogramm");
    expect(unitLabel(unit("duration", "h"), 1, "fr")).toBe("heure");
    expect(unitLabel(unit("duration", "h"), 2, "fr")).toBe("heures");
    expect(unitLabel(kg, 2, "en-US", "short")).toBe("kg");
    expect(unitLabel(unit("temperature", "C"), 20, "en-US", "short")).toBe("°C");
  });

  it("has words of its own where the browser has none", () => {
    expect(unitLabel(unit("area", "m2"), 1, "en-US")).toBe("square meter");
    expect(unitLabel(unit("area", "m2"), 2, "en-US")).toBe("square meters");
    expect(unitLabel(unit("area", "m2"), 2, "en-US", "short")).toBe("m²");
    expect(unitLabel(unit("storageBinary", "MiB"), 2, "en-US", "short")).toBe("MiB");
  });

  it("takes yours first, and the value if there is nothing else", () => {
    const boxes: UnitDefinition = {
      value: "box",
      label: { one: "коробка", few: "коробки", other: "коробок" },
    };
    expect(unitLabel(boxes, 1, "ru")).toBe("коробка");
    expect(unitLabel(boxes, 3, "ru")).toBe("коробки");
    expect(unitLabel(boxes, 5, "ru")).toBe("коробок");
    expect(unitLabel(boxes, 5, "ru", "short")).toBe("box");
    expect(unitLabel({ value: "kg", intl: "kilogram", label: "Kilo" }, 5, "en-US")).toBe("Kilo");
    expect(unitLabel({ value: "crate" }, 5, "en-US")).toBe("crate");
    expect(unitLabel({ value: "crate", intl: "no-such-unit" }, 5, "en-US")).toBe("crate");
  });
});

describe("formatUnit", () => {
  /** With ordinary spaces: the one before a unit doesn't break. */
  const write = (...args: Parameters<typeof formatUnit>) => formatUnit(...args).replace(/\s/g, " ");

  it("writes the amount with its unit, as the language does it", () => {
    expect(write(1000, unit("mass", "g"), "en-US", "long")).toBe("1,000 grams");
    expect(write(2.5, unit("mass", "kg"), "de")).toBe("2,5 kg");
    expect(write(21.5, unit("temperature", "C"), "en-US")).toBe("21.5°C");
    expect(write(1, unit("area", "m2"), "en-US", "long")).toBe("1 square meter");
    expect(write(40, unit("area", "m2"), "en-US")).toBe("40 m²");
  });

  it("rounds to what the unit needs, and never to nothing", () => {
    expect(write(453.59237, unit("mass", "g"), "en-US")).toBe("453.6 g");
    expect(write(0.000005, unit("mass", "t"), "en-US")).toBe("0.000005 t");
    expect(write(0.0283495, unit("mass", "kg"), "en-US")).toBe("0.0283 kg");
    expect(write(2.999, { value: "box", decimals: 0 }, "en-US")).toBe("3 box");
  });
});
