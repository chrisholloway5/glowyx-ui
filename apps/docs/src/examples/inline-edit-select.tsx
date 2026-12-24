"use client";

import {
  InlineEdit,
  InlineEditControl,
  InlineEditPreview,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Status,
} from "glowyx-ui";

const states = {
  open: { label: "Open", tone: "info" },
  waiting: { label: "Waiting for parts", tone: "warning" },
  done: { label: "Done", tone: "success" },
} as const;
type State = keyof typeof states;

const items = Object.entries(states).map(([value, { label }]) => ({ value, label }));

export default function InlineEditSelect() {
  return (
    <InlineEdit label="status" defaultValue="waiting" className="min-h-10 w-52 justify-center">
      <InlineEditPreview>
        {(value) => (
          <Status tone={states[value as State].tone}>{states[value as State].label}</Status>
        )}
      </InlineEditPreview>
      <InlineEditControl>
        {({ value, save, cancel, props }) => (
          <Select
            items={items}
            value={value}
            defaultOpen
            onValueChange={(next) => save(next ?? value)}
            onOpenChange={(open) => !open && cancel()}
          >
            <SelectTrigger {...props}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </InlineEditControl>
    </InlineEdit>
  );
}
