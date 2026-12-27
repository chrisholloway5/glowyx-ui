"use client";

import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import { useState } from "react";
import { type FoodDish, labels as ourLabels } from "./food-item-data";
import { FoodItemForm, type FoodItemFormOptions } from "./food-item-form";

export interface FoodItemDialogProps extends FoodItemFormOptions {
  /** The dish that somebody pressed on a menu, or `null` while none is open. */
  dish: FoodDish | null;
  onClose: () => void;
}

const parts = { Body: ResponsiveDialogBody, Foot: ResponsiveDialogFooter };

/** The same choices over a menu: a window in the middle, and a sheet on a phone. It closes once the dish is added. */
export function FoodItemDialog({ dish, onClose, onRemove, ...options }: FoodItemDialogProps) {
  const labels = { ...ourLabels, ...options.labels };
  // It stays while the window closes, which would be empty for a moment.
  const [shown, setShown] = useState({ dish, value: options.value });
  if (dish && (dish !== shown.dish || options.value !== shown.value)) {
    setShown({ dish, value: options.value });
  }
  return (
    <ResponsiveDialog open={dish !== null} onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent size="md" closeLabel={labels.close}>
        {shown.dish && (
          <>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>{shown.dish.name}</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>{shown.dish.description}</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <FoodItemForm
              key={shown.dish.id}
              {...options}
              dish={shown.dish}
              value={shown.value}
              dialog={parts}
              onAdded={onClose}
              onRemove={
                onRemove &&
                (() => {
                  onRemove();
                  onClose();
                })
              }
            >
              {shown.dish.picture && (
                <div className="aspect-[2/1] w-full overflow-hidden rounded-lg *:size-full *:object-cover [&_img]:size-full [&_img]:object-cover">
                  {shown.dish.picture}
                </div>
              )}
            </FoodItemForm>
          </>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
