"use client";

import type { EventCalendarResources } from "./event-calendar.js";
import { Field, FieldLabel } from "./field.js";
import { NativeSelect } from "./native-select.js";

export interface EventCalendarRowFieldProps {
  resources: EventCalendarResources;
  /** The id of the row, or an empty text. */
  value: string;
  onValueChange: (id: string) => void;
  size?: "sm" | "md" | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
}

/** Asks whose row an event is for, where dragging it there isn't the only way. */
export function EventCalendarRowField({
  resources,
  onValueChange,
  className,
  ...props
}: EventCalendarRowFieldProps) {
  type Row = (typeof resources.list)[number];
  const groups: { name: string | undefined; rows: Row[] }[] = [];
  for (const row of resources.list) {
    const last = groups.at(-1);
    if (last && last.name === row.group) last.rows.push(row);
    else groups.push({ name: row.group, rows: [row] });
  }
  return (
    <Field className={className}>
      <FieldLabel>{resources.label}</FieldLabel>
      <NativeSelect {...props} onValueChange={(next) => onValueChange(next ?? "")}>
        {groups.map(({ name, rows }) => {
          const options = rows.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ));
          return name === undefined ? (
            options
          ) : (
            <optgroup key={rows[0]?.id} label={name}>
              {options}
            </optgroup>
          );
        })}
      </NativeSelect>
    </Field>
  );
}
