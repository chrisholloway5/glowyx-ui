"use client";

import { NumberField } from "glowyx-ui";
import { useState } from "react";
import { controlId } from "./control.ts";
import { type ControlProps, isOptional, nameId, Row } from "./row";

const format = { useGrouping: false, maximumFractionDigits: 6 } as const;

export default function NumberControl({ control, value, onChange }: ControlProps) {
  const number = typeof value === "number" ? value : null;
  // While the field is empty the last number stays, unless the prop can do without one.
  const [empty, setEmpty] = useState(false);
  return (
    <Row control={control}>
      <NumberField
        id={controlId(control.part, control.prop)}
        aria-labelledby={nameId(control)}
        size="sm"
        value={empty ? null : number}
        step={control.step ?? 1}
        format={format}
        onValueChange={(next) => {
          setEmpty(next === null);
          if (next !== null) onChange(next);
          else if (isOptional(control)) onChange(undefined);
        }}
      />
    </Row>
  );
}
