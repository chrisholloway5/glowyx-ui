"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useSettingsLock,
} from "glowyx-ui";

interface ChoiceProps {
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

/** One of a few, in a Field that names it. */
export function Choice({ options, value, onChange }: ChoiceProps) {
  const { readOnly, ...lock } = useSettingsLock();
  return (
    <Select
      readOnly={readOnly}
      items={options}
      value={value}
      onValueChange={(next: string | null) => next !== null && onChange(next)}
    >
      <SelectTrigger {...lock} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
