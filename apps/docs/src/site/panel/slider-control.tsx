"use client";

import { Slider } from "glowyx-ui";
import { controlId } from "./control.ts";
import { type ControlProps, nameId, Row } from "./row";

const format = { useGrouping: false, maximumFractionDigits: 3 } as const;

export default function SliderControl({ control, value, onChange }: ControlProps) {
  const [min, max, step] = control.range ?? [0, 100, 1];
  const number = typeof value === "number" ? value : min;
  return (
    <Row
      control={control}
      aside={
        <span aria-hidden="true" className="text-code text-muted-foreground tabular-nums">
          {number}
        </span>
      }
    >
      <div id={controlId(control.part, control.prop)}>
        <Slider
          aria-labelledby={nameId(control)}
          value={number}
          min={min}
          max={max}
          step={step}
          largeStep={step * 5}
          format={format}
          onValueChange={onChange}
        />
      </div>
    </Row>
  );
}
