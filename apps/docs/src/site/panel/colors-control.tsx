"use client";

import { ColorField } from "../color-field";
import { controlId } from "./control.ts";
import { type ControlProps, Name, nameId } from "./row";

/** A field for each colour. How many there are is the scene's. */
export default function ColorsControl({ control, value, onChange }: ControlProps) {
  const colors: readonly unknown[] = Array.isArray(value) ? value : [value];
  return (
    // biome-ignore lint/a11y/useSemanticElements: a legend can't stand in line with the other names
    <div
      id={controlId(control.part, control.prop)}
      role="group"
      aria-labelledby={nameId(control)}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <Name control={control} />
      {colors.map((color, index) => (
        <ColorField
          // biome-ignore lint/suspicious/noArrayIndexKey: a colour is known by its place
          key={index}
          label={colors.length > 1 ? `${control.prop} ${index + 1}` : control.prop}
          labelClassName="sr-only"
          format="css"
          value={String(color)}
          onValueChange={(next) =>
            onChange(
              Array.isArray(value) ? value.map((each, at) => (at === index ? next : each)) : next,
            )
          }
        />
      ))}
    </div>
  );
}
