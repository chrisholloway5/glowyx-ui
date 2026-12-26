import { type AddOnPickerValue, fromMinor, toMinor } from "glowyx-ui";
import type { FoodDish, FoodOption } from "./food-item-data";

/** Every option that was chosen, once for each time it was. */
const chosenIn = (options: readonly FoodOption[], chosen: Readonly<Record<string, number>> = {}) =>
  options.flatMap((option) => Array.from({ length: chosen[option.id] ?? 0 }, () => option));

/** What a dish costs with these choices, exact to the cent. Your server has to work it out again. */
export function sumOf(
  dish: FoodDish,
  choices: AddOnPickerValue,
  quantity: number,
  currency: string,
): string {
  const extras = (dish.groups ?? []).flatMap(({ id, options, free = 0 }) => {
    const prices = chosenIn(options, choices[id]).map(({ price = 0 }) => toMinor(price, currency));
    const dearest = prices.filter((price) => price > 0).sort((one, other) => other - one);
    // What makes it cheaper always does, and uses up none of the free ones.
    return [...dearest.slice(free), ...prices.filter((price) => price < 0)];
  });
  const one = extras.reduce((sum, price) => sum + price, toMinor(dish.price, currency));
  return fromMinor(one * quantity, currency);
}

/**
 * What is in the dish as it is chosen now. `undefined` as soon as nobody has said it of one part. What the kitchen
 * leaves out stays in this list: the board and the knife are the same.
 */
export function containsOf(dish: FoodDish, choices: AddOnPickerValue): string[] | undefined {
  const parts = [
    dish.contains,
    ...(dish.groups ?? []).flatMap(({ id, options }) =>
      chosenIn(options, choices[id]).map(({ contains }) => contains),
    ),
  ];
  const known = parts.filter((part) => part !== undefined);
  return known.length < parts.length ? undefined : [...new Set(known.flat())];
}
