import { cn } from "cn";
import { type Allergen, Badge, Button, formatMoney } from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import type { MenuDish, labels as ourLabels } from "./food-menu-data";

export interface FoodMenuDishProps {
  dish: MenuDish;
  headingLevel: number;
  /** How many of it are in the order. */
  count: number;
  /** Why it can't be ordered now, such as "Only from 11:30 to 14:30". */
  closed: string | undefined;
  /** While its sizes are being fetched. */
  isLoading: boolean;
  onAdd: () => void;
  allergens: readonly Allergen[];
  diets: readonly Allergen[];
  currency: string;
  locale: string;
  labels: typeof ourLabels;
}

/** Whether a size or the like makes it cost more, so that its price is only where it begins. */
const isFrom = ({ groups }: MenuDish) =>
  groups?.some(
    ({ least = 0, options }) => least > 0 && options.some(({ price = 0 }) => Number(price) > 0),
  );

/** One dish of the menu: what it is, what is in it, what it costs, and a plus. */
export function FoodMenuDish({
  dish,
  headingLevel,
  count,
  closed,
  isLoading,
  onAdd,
  allergens,
  diets,
  currency,
  locale,
  labels,
}: FoodMenuDishProps) {
  const Heading = `h${headingLevel}` as "h4";
  const money = (amount: string) => formatMoney(amount, { currency, locale });
  const namesOf = (list: readonly Allergen[], ids: readonly string[] = []) =>
    list.filter(({ id }) => ids.includes(id)).map(({ label }) => label);
  const inside = namesOf(allergens, dish.contains).join(", ").toLowerCase();
  const near = namesOf(allergens, dish.traces).join(", ").toLowerCase();
  // Who is told "vegan" needs no "vegetarian" beside it.
  const suits = namesOf(diets, dish.suits).at(-1);
  let price = money(dish.price);
  if (dish.byWeight) {
    const { price: unit, per, about } = dish.byWeight;
    price = labels.byWeight(money(unit), per, about);
  } else if (isFrom(dish)) price = labels.from(price);

  let name = labels.add(dish.name, price);
  if (dish.groups?.length) name = labels.choose(dish.name, price);
  else if (count > 0) name = labels.addMore(dish.name, count);

  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-4",
        dish.picture ? "items-start" : "items-center",
      )}
    >
      <div className="grid min-w-0 grid-cols-1 gap-1">
        <Heading className="m-0 font-medium text-base wrap-anywhere">{dish.name}</Heading>
        {dish.description && (
          <p className="m-0 text-pretty text-muted-foreground text-sm wrap-anywhere">
            {dish.description}
          </p>
        )}
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="font-medium tabular-nums" suppressHydrationWarning>
            {price}
          </span>
          {suits && <Badge variant="outline">{suits}</Badge>}
          {closed && (
            <Badge variant="secondary" suppressHydrationWarning>
              {closed}
            </Badge>
          )}
        </p>
        <p className="m-0 text-muted-foreground text-xs/5">
          {dish.contains ? inside && labels.contains(inside) : labels.notStated}
          {dish.contains && !inside && !near && labels.none}
          {(inside || !dish.contains) && near && ". "}
          {near && labels.mayContain(near)}
        </p>
      </div>
      {(dish.picture || !closed) && (
        // Of the window at most, or large text has no room beside it.
        <div className={cn("relative", dish.picture && "size-[min(6rem,28vw)]")}>
          {dish.picture && (
            <div
              className={cn(
                "size-full overflow-hidden rounded-lg *:size-full *:object-cover [&_img]:size-full [&_img]:object-cover",
                closed && "opacity-60",
              )}
            >
              {dish.picture}
            </div>
          )}
          {!closed && (
            <Button
              size="icon-lg"
              variant={count > 0 ? "default" : "outline"}
              className={cn(
                "rounded-full tabular-nums noscript:hidden",
                dish.picture && "absolute -end-2 -bottom-2",
              )}
              aria-label={name}
              suppressHydrationWarning
              aria-haspopup={dish.groups?.length ? "dialog" : undefined}
              loading={isLoading}
              onClick={onAdd}
            >
              {count > 0 ? count : <PlusIcon aria-hidden="true" />}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
