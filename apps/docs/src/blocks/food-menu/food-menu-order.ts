import { type AddOnPickerValue, fromMinor, toMinor } from "glowyx-ui";
import type { MenuCourse, MenuDish, MenuOption } from "./food-menu-data";

/** A dish as somebody wants it, by the ids of the menu. */
export interface MenuLine {
  dish: string;
  /** How many of each option, by group: `{ size: { large: 1 } }`. */
  choices: AddOnPickerValue;
  quantity: number;
}

export type MenuWay = "delivery" | "collection";

/**
 * What a line can be missing by now: the dish left the menu, or can't be had with these choices any more, it ran out,
 * isn't served at this hour, or doesn't travel.
 */
export type Obstacle = "gone" | "soldOut" | "notNow" | "collectOnly";

/** The same dish with the same choices is one line. */
export const keyOf = ({ dish, choices }: Pick<MenuLine, "dish" | "choices">) =>
  [
    dish,
    ...Object.entries(choices).flatMap(([group, options]) =>
      Object.entries(options).flatMap(([option, count]) =>
        count > 0 ? [`${group}/${option}/${count}`] : [],
      ),
    ),
  ]
    .sort()
    .join(" ");

/** The dish of a line, and the course that it stands in. */
export function placeOf(courses: readonly MenuCourse[], { dish: id }: Pick<MenuLine, "dish">) {
  for (const course of courses) {
    const dish = course.dishes.find((one) => one.id === id);
    if (dish) return { course, dish };
  }
  return undefined;
}

export const chosenOf = (
  dish: MenuDish,
  choices: AddOnPickerValue,
): (MenuOption & { count: number })[] =>
  (dish.groups ?? []).flatMap(({ id, options }) =>
    options.flatMap((option) => {
      const count = choices[id]?.[option.id] ?? 0;
      return count > 0 ? [{ ...option, count }] : [];
    }),
  );

/** One of it, with what was chosen, exact to the cent. Your server has to work it out again. */
export const priceOf = (dish: MenuDish, choices: AddOnPickerValue, currency: string) =>
  chosenOf(dish, choices).reduce(
    (sum, { price = 0, count }) => sum + toMinor(price, currency) * count,
    toMinor(dish.price, currency),
  );

/**
 * What is known to be in it with these choices, and whether the kitchen has said it of every part. What is known
 * counts all the same: nuts in the sauce don't go away because nobody has said what is in the bread.
 */
export function containsOf(
  dish: MenuDish,
  choices: AddOnPickerValue,
): { contains: string[]; isWhole: boolean } {
  const parts = [dish, ...chosenOf(dish, choices)].map(({ contains }) => contains);
  return {
    contains: [...new Set(parts.flatMap((part) => part ?? []))],
    isWhole: !parts.includes(undefined),
  };
}

/** Whether a course is served at `"12:40"`. Nobody knows the time before the page has woken up: `null` says yes. */
export function isServed({ served }: MenuCourse, time: string | null): boolean {
  if (!served || time === null) return true;
  const { start, end } = served;
  // Some supper ends after midnight.
  return end > start ? time >= start && time < end : time >= start || time < end;
}

export function obstacleOf(
  courses: readonly MenuCourse[],
  line: Pick<MenuLine, "dish" | "choices">,
  { time, way }: { time: string | null; way: MenuWay },
): Obstacle | undefined {
  const place = placeOf(courses, line);
  if (!place) return "gone";
  const wanted = Object.values(line.choices).flatMap((options) =>
    Object.values(options).filter((count) => count > 0),
  );
  if (chosenOf(place.dish, line.choices).length < wanted.length) return "gone";
  const isAsChosen = (place.dish.groups ?? []).every(({ id, least = 0, most = Infinity }) => {
    const count = Object.values(line.choices[id] ?? {}).reduce((sum, each) => sum + each, 0);
    return count >= least && count <= most;
  });
  if (!isAsChosen) return "gone";
  if (place.dish.soldOut) return "soldOut";
  if (!isServed(place.course, time)) return "notNow";
  if (place.dish.collectOnly && way === "delivery") return "collectOnly";
  return undefined;
}

export interface MenuSums {
  count: number;
  dishes: string;
  fee: string;
  total: string;
  /** What is missing until somebody delivers it, or `null`. */
  short: string | null;
  /** What is missing until the delivery is free, or `null`. */
  untilFree: string | null;
  /** Whether something in it has to be weighed first. */
  isAbout: boolean;
}

/** What the order comes to. Lines that can't come along aren't in it. */
export function sumsOf(
  courses: readonly MenuCourse[],
  lines: readonly MenuLine[],
  delivery: { fee: string; freeFrom?: string; least?: string } | null,
  currency: string,
): MenuSums {
  const cents = (amount: string) => toMinor(amount, currency);
  const text = (amount: number) => fromMinor(amount, currency);
  const known = lines.flatMap((line) => {
    const dish = placeOf(courses, line)?.dish;
    return dish ? [{ ...line, dish }] : [];
  });
  const dishes = known.reduce(
    (sum, { dish, choices, quantity }) => sum + priceOf(dish, choices, currency) * quantity,
    0,
  );
  const until = (sum: string | undefined) => {
    const rest = sum === undefined ? 0 : cents(sum) - dishes;
    return delivery && dishes > 0 && rest > 0 ? text(rest) : null;
  };
  const isFree = delivery?.freeFrom !== undefined && dishes >= cents(delivery.freeFrom);
  const fee = delivery && dishes > 0 && !isFree ? cents(delivery.fee) : 0;
  return {
    count: known.reduce((sum, { quantity }) => sum + quantity, 0),
    dishes: text(dishes),
    fee: text(fee),
    total: text(dishes + fee),
    short: until(delivery?.least),
    untilFree: until(delivery?.freeFrom),
    isAbout: known.some(({ dish }) => dish.byWeight),
  };
}
