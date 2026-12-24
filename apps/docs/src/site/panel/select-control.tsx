"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "glowyx-ui";
import { controlId } from "./control.ts";
import { type ControlProps, isOptional, nameId, Row } from "./row";

/** For more values than chips can show at a glance. */
export default function SelectControl({ control, value, onChange }: ControlProps) {
  const { options = [] } = control;
  const items = [
    ...(isOptional(control) ? [{ value: "", label: "–" }] : []),
    ...options.map((option) => ({ value: String(option), label: String(option) })),
  ];
  return (
    <Row control={control}>
      <Select
        items={items}
        value={value === undefined ? "" : String(value)}
        onValueChange={(chosen) =>
          onChange(options.find((option) => String(option) === chosen) ?? undefined)
        }
      >
        <SelectTrigger
          id={controlId(control.part, control.prop)}
          aria-labelledby={nameId(control)}
          size="sm"
          className="w-full font-mono"
        >
          <SelectValue placeholder="–" />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="font-mono text-code">
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Row>
  );
}
