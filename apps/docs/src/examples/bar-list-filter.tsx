"use client";

import { BarList } from "glowyx-ui";
import { useState } from "react";

const sources = [
  { name: "Search", value: 5120 },
  { name: "Direct", value: 2840 },
  { name: "Newsletter", value: 1960 },
  { name: "Other websites", value: 720 },
];

export default function BarListFilter() {
  const [source, setSource] = useState<string | null>("Newsletter");
  const visits = sources
    .filter(({ name }) => source === null || name === source)
    .reduce((sum, { value }) => sum + value, 0);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <BarList
        data={sources}
        scale="total"
        value={source}
        onValueChange={setSource}
        label="Visits by source"
        locale="en-US"
      />
      <p className="text-muted-foreground text-sm" aria-live="polite" suppressHydrationWarning>
        {`${visits.toLocaleString("en-US")} visits from ${source ?? "all sources"}`}
      </p>
    </div>
  );
}
