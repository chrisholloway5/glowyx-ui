"use client";

import {
  Badge,
  SegmentedControl,
  SegmentedControlItem,
  SmoothList,
  SmoothListItem,
} from "glowyx-ui";
import { useState } from "react";

const projects = [
  { id: "library", name: "A library in a barn", kind: "Public" },
  { id: "loft", name: "Loft over the bakery", kind: "Homes" },
  { id: "school", name: "School with a roof garden", kind: "Public" },
  { id: "boat", name: "Boathouse for two", kind: "Homes" },
  { id: "mill", name: "The old mill, awake", kind: "Homes" },
  { id: "market", name: "Market hall", kind: "Public" },
];

export default function SmoothListFilter() {
  const [kind, setKind] = useState("All");
  const shown = projects.filter((project) => kind === "All" || project.kind === kind);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl aria-label="Show" value={kind} onValueChange={setKind}>
          <SegmentedControlItem value="All">All</SegmentedControlItem>
          <SegmentedControlItem value="Homes">Homes</SegmentedControlItem>
          <SegmentedControlItem value="Public">Public</SegmentedControlItem>
        </SegmentedControl>
        <p role="status" className="text-muted-foreground text-sm">
          {shown.length} projects
        </p>
      </div>
      <SmoothList
        variant="zoom"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(12rem,100%),1fr))] gap-3"
      >
        {shown.map((project) => (
          <SmoothListItem
            key={project.id}
            className="flex min-h-28 flex-col items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground"
          >
            <span className="font-medium">{project.name}</span>
            <Badge variant="secondary">{project.kind}</Badge>
          </SmoothListItem>
        ))}
      </SmoothList>
    </div>
  );
}
