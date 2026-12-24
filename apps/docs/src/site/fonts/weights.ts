import type { FontItem } from "../../content/item.ts";

const names: Readonly<Record<number, string>> = {
  100: "Thin",
  200: "Extra light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
  800: "Extra bold",
  900: "Black",
  1000: "Extra black",
};

export const weightName = (weight: number): string => names[weight] ?? String(weight);

type Weighed = Pick<FontItem, "font" | "about">;

/** From where to where the weight of a variable font goes. */
export const weightRange = ({ font, about }: Weighed) =>
  font.weights ? undefined : about?.axes?.find(({ tag }) => tag === "wght");

/** The weights that have a name and that the font has a drawing for. */
export function weightsOf(item: Weighed): number[] {
  if (item.font.weights) return item.font.weights.map(Number);
  const range = weightRange(item);
  if (!range) return [400];
  return Object.keys(names)
    .map(Number)
    .filter((weight) => weight >= range.min && weight <= range.max);
}

/** The font's own weight nearest to bold: the browser would smear a lighter one. */
export const headingWeight = (item: Weighed): number =>
  weightsOf(item).reduce((best, each) =>
    Math.abs(each - 700) < Math.abs(best - 700) ? each : best,
  );
