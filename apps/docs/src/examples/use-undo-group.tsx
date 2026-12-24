"use client";

import { Button, Field, FieldLabel, Input, Switch, useUndo } from "glowyx-ui";

export default function UseUndoGroup() {
  const { value, set, undo, redo, canUndo, canRedo } = useUndo({
    dish: "Lentil soup",
    price: "7.50",
    vegan: true,
  });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Dish</FieldLabel>
        <Input
          value={value.dish}
          // The letters typed one after the other are one step.
          onValueChange={(dish) => set((now) => ({ ...now, dish }), { group: "dish" })}
        />
      </Field>
      <Field>
        <FieldLabel>Price in euros</FieldLabel>
        <Input
          inputMode="decimal"
          value={value.price}
          onValueChange={(price) => set((now) => ({ ...now, price }), { group: "price" })}
        />
      </Field>
      <Field className="flex-row items-center justify-between">
        <FieldLabel>Vegan</FieldLabel>
        <Switch
          checked={value.vegan}
          // A switch is a step each time.
          onCheckedChange={(vegan) => set((now) => ({ ...now, vegan }))}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" focusableWhenDisabled disabled={!canUndo} onClick={undo}>
          Undo
        </Button>
        <Button variant="outline" focusableWhenDisabled disabled={!canRedo} onClick={redo}>
          Redo
        </Button>
      </div>
    </div>
  );
}
