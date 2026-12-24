"use client";

import { SearchField } from "glowyx-ui";
import { useState } from "react";

const plants = ["Basil", "Chives", "Lemon balm", "Mint", "Oregano", "Rosemary", "Sage", "Thyme"];

export default function SearchFieldBasic() {
  const [query, setQuery] = useState("");
  const found = plants.filter((plant) => plant.toLowerCase().includes(query.trim().toLowerCase()));
  const count = `${found.length} ${found.length === 1 ? "herb" : "herbs"}`;

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <SearchField
        aria-label="Search herbs"
        placeholder="e.g. Mint"
        value={query}
        onValueChange={setQuery}
        resultText={count}
      />
      <p className="text-muted-foreground text-sm">{count}</p>
      <ul className="flex min-h-56 flex-col gap-2 text-sm">
        {found.map((plant) => (
          <li key={plant}>{plant}</li>
        ))}
      </ul>
    </div>
  );
}
