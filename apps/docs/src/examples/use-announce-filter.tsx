"use client";

import { Input, Label, useAnnounce } from "glowyx-ui";
import { useId, useState } from "react";

const tools = ["Bow saw", "Bench plane", "Chisel", "Clamp", "Hand drill", "Mallet", "Spirit level"];

const matching = (query: string) =>
  tools.filter((tool) => tool.toLowerCase().includes(query.trim().toLowerCase()));

const found = (count: number) =>
  count === 0 ? "No tool found" : count === 1 ? "1 tool" : `${count} tools`;

export default function UseAnnounceFilter() {
  const id = useId();
  const [query, setQuery] = useState("");
  const { announce, region } = useAnnounce();
  const shown = matching(query);

  return (
    <div className="relative flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor={id}>Find a tool</Label>
      <Input
        id={id}
        value={query}
        onValueChange={(next) => {
          setQuery(next);
          announce(found(matching(next).length));
        }}
      />
      <p className="text-muted-foreground text-sm">{found(shown.length)}</p>
      <ul className="h-64 divide-y divide-border text-sm">
        {shown.map((tool) => (
          <li key={tool} className="py-2">
            {tool}
          </li>
        ))}
      </ul>
      {region}
    </div>
  );
}
