import type { ReactNode } from "react";
import type { Dish } from "@/content/house";
import { priceOf } from "@/lib/prices";
import { LeaderLine } from "./leader-line";

export interface DishLineProps {
  dish: Pick<Dish, "name" | "about" | "price">;
  /** Beside the price, such as "from". */
  before?: ReactNode;
  children?: ReactNode;
}

/** One dish as the card has it: its name, dots, its price, and what is on the plate. */
export function DishLine({ dish: { name, about, price }, before, children }: DishLineProps) {
  return (
    <>
      <LeaderLine
        name={
          <span className="text-balance font-serif text-2xl leading-tight print:text-lg/5">
            {name}
          </span>
        }
        end={
          <>
            {before && <span className="text-muted-foreground text-sm">{before} </span>}
            {priceOf(price)}
          </>
        }
      />
      <p className="mt-0.5 max-w-[34rem] text-pretty sm:pe-14 text-muted-foreground text-sm/6 print:pe-4 print:text-xs/4">
        {about}
      </p>
      {children}
    </>
  );
}
