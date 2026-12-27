"use client";

import { Button, Toggle, useItemList } from "glowyx-ui";

const toppings = ["Basil", "Olives", "Onion", "Peppers", "Mushrooms"];

export default function UseItemListBasic() {
  const chosen = useItemList(["Basil"], { max: 3 });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <fieldset className="flex min-w-0 flex-wrap gap-2">
        <legend className="sr-only">Toppings</legend>
        {toppings.map((topping) => (
          <Toggle
            key={topping}
            variant="outline"
            pressed={chosen.has(topping)}
            disabled={chosen.full && !chosen.has(topping)}
            onPressedChange={() => chosen.toggle(topping)}
          >
            {topping}
          </Toggle>
        ))}
      </fieldset>
      <p className="text-muted-foreground text-sm">
        {chosen.items.length} of 3 chosen{chosen.full ? ". That is all that fits." : "."}
      </p>
      <Button variant="ghost" className="self-start" onClick={() => chosen.reset()}>
        Start again
      </Button>
    </div>
  );
}
