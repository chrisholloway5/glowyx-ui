"use client";

import { VirtualList } from "glowyx-ui";

const trees = ["Rowan", "Silver birch", "Field maple", "Hornbeam", "Wild cherry", "Aspen", "Yew"];
const places = ["North bank", "Old orchard", "Mill lane", "Churchyard", "Lower field"];

const plantings = Array.from({ length: 4000 }, (_, index) => ({
  id: index + 1,
  tree: trees[(index * 3) % trees.length],
  place: places[(index * 7) % places.length],
  height: (((index * 13) % 70) / 10 + 1).toFixed(1),
}));

export default function VirtualListGrid() {
  return (
    <VirtualList
      items={plantings}
      getKey={({ id }) => id}
      columns="auto"
      minColumnWidth={180}
      gap={12}
      estimate={98}
      label="Trees planted"
      height={380}
      className="w-full"
    >
      {({ id, tree, place, height }) => (
        <div className="h-full rounded-lg border border-border bg-card p-4 text-sm">
          <p className="text-muted-foreground text-xs tabular-nums">No. {id}</p>
          <p className="font-medium">{tree}</p>
          <p className="text-muted-foreground">
            {place}, {height} m
          </p>
        </div>
      )}
    </VirtualList>
  );
}
