"use client";

import {
  AddOnGroup,
  AddOnOption,
  AddOnPicker,
  type AddOnPickerActions,
  type AddOnPickerValue,
  Button,
  euAllergens,
  QuantityStepper,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import { useRef, useState } from "react";
import type { Dish } from "@/content/house";
import { menu, order as words } from "@/content/words";
import { priceOfLine } from "@/lib/orders";
import { priceOf } from "@/lib/prices";

export interface OrderDishProps {
  /** `null` closes it. */
  dish: Dish | null;
  onClose: () => void;
  onAdd: (dish: Dish, choices: AddOnPickerValue, quantity: number) => void;
}

/** Asks how somebody would like a dish: a window on a wide screen, a sheet on a phone. */
export function OrderDish({ dish, onClose, onAdd }: OrderDishProps) {
  // It stays while the window closes, or that would be empty for a moment.
  const [last, setLast] = useState(dish);
  if (dish && dish !== last) setLast(dish);
  return (
    <ResponsiveDialog open={dish !== null} onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent>
        {last && (
          <Choices
            key={last.id}
            dish={last}
            onAdd={(choices, quantity) => {
              onAdd(last, choices, quantity);
              onClose();
            }}
          />
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** What has to be chosen begins with the first of it. */
const firstOf = ({ home = [] }: Dish): AddOnPickerValue =>
  Object.fromEntries(
    home.flatMap(({ id, least = 0, options: [first] }) =>
      least > 0 && first ? [[id, { [first.id]: 1 }]] : [],
    ),
  );

const names = (contains: readonly string[]) =>
  contains
    .map((id) => euAllergens.find((each) => each.id === id)?.label.toLowerCase() ?? id)
    .join(", ");

function Choices({
  dish,
  onAdd,
}: {
  dish: Dish;
  onAdd: (choices: AddOnPickerValue, quantity: number) => void;
}) {
  const picker = useRef<AddOnPickerActions>(null);
  const [choices, setChoices] = useState(() => firstOf(dish));
  const [quantity, setQuantity] = useState(1);
  const total = Number(priceOfLine({ dish: dish.id, choices })) * quantity;
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle className="text-3xl">{dish.name}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{dish.about}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <AddOnPicker value={choices} onValueChange={setChoices} actionsRef={picker}>
          {dish.home?.map(({ id, name, least, most, options }) => (
            <AddOnGroup key={id} name={id} label={name} min={least} max={most}>
              {options.map(({ id: option, name: label, price, contains }) => (
                <AddOnOption
                  key={option}
                  value={option}
                  label={label}
                  price={price}
                  detail={contains && menu.contains(names(contains))}
                />
              ))}
            </AddOnGroup>
          ))}
        </AddOnPicker>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter className="flex-row items-center justify-between gap-4">
        <QuantityStepper
          value={quantity}
          onValueChange={setQuantity}
          itemName={dish.name}
          max={20}
          size="lg"
        />
        <Button
          size="lg"
          className="flex-1"
          onClick={() => picker.current?.validate() !== false && onAdd(choices, quantity)}
        >
          {words.add}, {priceOf(total)}
        </Button>
      </ResponsiveDialogFooter>
    </>
  );
}
