"use client";

import {
  AddOnGroup,
  AddOnOption,
  AddOnPicker,
  type AddOnPickerActions,
  Button,
  MoneyProvider,
  Price,
  sumMoney,
} from "glowyx-ui";
import { useRef, useState } from "react";

export default function AddOnPickerBasic() {
  const picker = useRef<AddOnPickerActions>(null);
  const [extra, setExtra] = useState("0.00");
  const [added, setAdded] = useState(false);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-md flex-col gap-6">
        <AddOnPicker
          actionsRef={picker}
          onValueChange={(_, { extra }) => {
            setExtra(extra);
            setAdded(false);
          }}
        >
          <AddOnGroup name="base" label="Base" min={1} max={1}>
            <AddOnOption value="classic" label="Classic" />
            <AddOnOption value="wholemeal" label="Wholemeal" price="1.00" />
            <AddOnOption
              value="gluten-free"
              label="Without gluten"
              price="2.50"
              detail="From an oven that also bakes wheat"
            />
          </AddOnGroup>
          <AddOnGroup name="toppings" label="Extra toppings" max={3}>
            <AddOnOption value="olives" label="Olives" price="1.50" />
            <AddOnOption value="mushrooms" label="Mushrooms" price="1.50" />
            <AddOnOption value="artichokes" label="Artichokes" price="2.00" />
            <AddOnOption value="mozzarella" label="Buffalo mozzarella" price="2.80" />
            <AddOnOption
              value="anchovies"
              label="Anchovies"
              price="2.20"
              disabled
              reason="Sold out today"
            />
          </AddOnGroup>
        </AddOnPicker>
        <Button size="lg" onClick={() => setAdded(picker.current?.validate() ?? false)}>
          Add to cart
          <Price value={sumMoney(["9.50", extra], "EUR")} className="text-inherit" />
        </Button>
        <p role="status" className="-mt-3 text-center text-muted-foreground text-sm">
          {added && "Pizza Margherita is in the cart."}
        </p>
      </div>
    </MoneyProvider>
  );
}
