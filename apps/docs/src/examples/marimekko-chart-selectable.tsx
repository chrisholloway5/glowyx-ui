"use client";

import { MarimekkoChart, type MarimekkoTile } from "glowyx-ui";
import { useState } from "react";

const visits = [
  { source: "Search", stayed: 5200, returned: 2300, left: 6100 },
  { source: "Newsletter", stayed: 1900, returned: 3400, left: 700 },
  { source: "Social", stayed: 1100, returned: 300, left: 3900 },
  { source: "Partners", stayed: 640, returned: 420, left: 380 },
];

export default function MarimekkoChartSelectable() {
  const [tile, setTile] = useState<MarimekkoTile | null>(null);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <MarimekkoChart
        data={visits}
        index="source"
        series={[
          { key: "returned", label: "Came back" },
          { key: "stayed", label: "Stayed a while" },
          { key: "left", label: "Left at once" },
        ]}
        onValueChange={(_, picked) => setTile(picked)}
        indexLabel="Source"
        label="What visitors did, by where they came from"
        locale="en-US"
      />
      <p className="text-muted-foreground text-sm">
        {tile
          ? `${tile.text} visitors from ${tile.column}: ${tile.total} of all.`
          : "Select a part to see how many visitors it stands for."}
      </p>
    </div>
  );
}
