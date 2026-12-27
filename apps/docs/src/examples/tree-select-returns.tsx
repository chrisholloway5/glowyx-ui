"use client";

import { Field, FieldLabel, TreeSelect, TreeSelectContent, TreeSelectTrigger } from "glowyx-ui";
import { useState } from "react";

const rooms = [
  {
    value: "ground",
    label: "Ground floor",
    children: [
      { value: "lobby", label: "Lobby" },
      { value: "cafe", label: "Café" },
    ],
  },
  {
    value: "first",
    label: "First floor",
    children: [
      { value: "library", label: "Library" },
      { value: "studio", label: "Studio" },
    ],
  },
];

const kinds = [
  { returns: "leaves", label: "Ends of the branches", start: ["lobby", "cafe", "library"] },
  { returns: "top", label: "Whole branches", start: ["ground", "library"] },
  { returns: "all", label: "Both", start: ["ground", "lobby", "cafe", "library"] },
] as const;

function Rooms({ returns, label, start }: (typeof kinds)[number]) {
  const [value, setValue] = useState<readonly string[]>(start);
  return (
    <Field className="min-w-0">
      <FieldLabel>{label}</FieldLabel>
      <TreeSelect
        multiple
        options={rooms}
        returns={returns}
        value={value}
        onValueChange={setValue}
        defaultExpanded="all"
      >
        <TreeSelectTrigger placeholder="Choose rooms" />
        <TreeSelectContent />
      </TreeSelect>
      <code className="wrap-anywhere text-muted-foreground text-xs">{JSON.stringify(value)}</code>
    </Field>
  );
}

export default function TreeSelectReturns() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-6">
      {kinds.map((kind) => (
        <Rooms key={kind.returns} {...kind} />
      ))}
    </div>
  );
}
