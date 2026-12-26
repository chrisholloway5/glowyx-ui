"use client";

import {
  AddOnGroup,
  AddOnOption,
  AddOnPicker,
  type AddOnPickerValue,
  type Allergen,
  Button,
  Form,
  formatMoney,
  fromMinor,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import { useState } from "react";
import type { MenuDish, labels as ourLabels } from "./food-menu-data";
import { type MenuLine, priceOf } from "./food-menu-order";

export interface FoodMenuOptionsProps {
  /** The dish that somebody pressed, or `null` while none is open. */
  dish: MenuDish | null;
  onAdd: (line: MenuLine) => void;
  onClose: () => void;
  allergens: readonly Allergen[];
  /** What the guest leaves out: an option with it can't be chosen, and says why. */
  without: readonly string[];
  currency: string;
  locale: string;
  labels: typeof ourLabels;
}

/** The sizes and sauces of a dish, over the menu. */
export function FoodMenuOptions({ dish, onClose, ...props }: FoodMenuOptionsProps) {
  // It stays while the window closes, which would be empty for a moment.
  const [shown, setShown] = useState(dish);
  if (dish && dish !== shown) setShown(dish);
  return (
    <ResponsiveDialog open={dish !== null} onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent closeLabel={props.labels.close}>
        {shown && <Choices key={shown.id} dish={shown} onClose={onClose} {...props} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function Choices({
  dish,
  onAdd,
  onClose,
  allergens,
  without,
  currency,
  locale,
  labels,
}: Omit<FoodMenuOptionsProps, "dish"> & { dish: MenuDish }) {
  const [choices, setChoices] = useState<AddOnPickerValue>({});
  const sum = fromMinor(priceOf(dish, choices, currency), currency);
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{dish.name}</ResponsiveDialogTitle>
        {dish.description && (
          <ResponsiveDialogDescription>{dish.description}</ResponsiveDialogDescription>
        )}
      </ResponsiveDialogHeader>
      <Form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          onAdd({ dish: dish.id, choices, quantity: 1 });
          onClose();
        }}
      >
        <ResponsiveDialogBody>
          <AddOnPicker
            value={choices}
            onValueChange={setChoices}
            currency={currency}
            locale={locale}
            className="gap-6"
            labels={{
              rule: ({ min, max = 1 }) => {
                if (min > 0) return labels.chooseOne;
                return max > 1 ? labels.chooseUpTo(max) : labels.ifYouLike;
              },
              chosen: ({ count, of }) => labels.chosen(count, of),
              limit: labels.most,
              missing: () => labels.missing,
              none: labels.noThanks,
              plus: labels.plus,
            }}
          >
            {dish.groups?.map(({ id, name, least, most, options }) => (
              <AddOnGroup key={id} name={id} label={name} min={least} max={most}>
                {options.map(({ id: option, name: label, price, contains }) => {
                  const names = allergens.filter((one) => contains?.includes(one.id));
                  const said = names.map((one) => one.label.toLowerCase()).join(", ");
                  const isOut =
                    without.length > 0 &&
                    (!contains || contains.some((one) => without.includes(one)));
                  const detail = contains ? said && labels.contains(said) : labels.notStated;
                  return (
                    <AddOnOption
                      key={option}
                      value={option}
                      label={label}
                      price={price}
                      disabled={isOut}
                      {...(isOut ? { reason: detail } : { detail })}
                    />
                  );
                })}
              </AddOnGroup>
            ))}
          </AddOnPicker>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="submit" size="lg" className="w-full">
            {labels.addSum(formatMoney(sum, { currency, locale }))}
          </Button>
        </ResponsiveDialogFooter>
      </Form>
    </>
  );
}
