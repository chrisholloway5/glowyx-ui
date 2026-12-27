import { useRemembered } from "glowyx-ui";
import { useCallback } from "react";
import { kitchen } from "@/content/house";
import { newId } from "./id";
import { chosenOf, dishOf, type Line } from "./orders";

const atMost = (quantity: number) => Math.min(quantity, kitchen.most);

/** What was stored may be older than the card: a dish that isn't on it any more is left out. */
function parse(raw: unknown): Line[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .filter(
      (line): line is Line =>
        typeof line?.id === "string" &&
        typeof line.choices === "object" &&
        line.choices !== null &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0 &&
        dishOf(line) !== undefined,
    )
    .map((line) => ({ ...line, quantity: atMost(line.quantity) }));
}

/** The same dish with the same choices is one line, however often it was added. */
export function idOf(dish: string, choices: Line["choices"]): string {
  const chosen = chosenOf({ dish, choices });
  return [dish, ...chosen.map(({ choice, option }) => `${choice.id}-${option.id}`)].join("_");
}

let orderId: string | undefined;
/**
 * Names the order of this basket. It is the same for each try, also when somebody has looked at another page in
 * between, until the kitchen has the order. After a reload and in another tab it is a new one.
 */
export const idOfOrder = () => {
  orderId ??= newId();
  return orderId;
};

const none: Line[] = [];

/** What somebody wants to take home. It is still there after a reload, and in the other tabs. */
export function useBasket() {
  const {
    value: lines,
    setValue,
    known,
  } = useRemembered("restaurant-basket", {
    defaultValue: none,
    parse,
  });
  const add = useCallback(
    (dish: string, choices: Line["choices"], quantity: number) => {
      const id = idOf(dish, choices);
      setValue((last) =>
        last.some((line) => line.id === id)
          ? last.map((line) =>
              line.id === id ? { ...line, quantity: atMost(line.quantity + quantity) } : line,
            )
          : [...last, { id, dish, choices, quantity }],
      );
    },
    [setValue],
  );
  /** 0 takes it out. */
  const setQuantity = useCallback(
    (id: string, quantity: number) =>
      setValue((last) =>
        last.flatMap((line) => {
          if (line.id !== id) return [line];
          return quantity > 0 ? [{ ...line, quantity }] : [];
        }),
      ),
    [setValue],
  );
  /** After an order. The next one is another one. */
  const empty = useCallback(() => {
    orderId = undefined;
    setValue([]);
  }, [setValue]);
  return { lines, known, add, setQuantity, empty };
}
