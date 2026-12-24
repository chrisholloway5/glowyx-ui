"use client";

import { SortableGroup, SortableHandle, SortableItem, SortableList } from "glowyx-ui";
import { useState } from "react";

const tasks: Record<string, string> = {
  plants: "Water the plants",
  dentist: "Call the dentist",
  parcel: "Take the parcel to the post office",
  bike: "Mend the bike",
  taxes: "Sort the receipts",
};

const lists = [
  { id: "today", label: "Today", empty: "Nothing left for today" },
  { id: "later", label: "Later", empty: "Nothing for later" },
] as const;

export default function SortableListTwoLists() {
  const [plan, setPlan] = useState({
    today: ["plants", "dentist", "parcel"],
    later: ["bike", "taxes"],
  });
  return (
    <SortableGroup
      value={plan}
      onValueChange={setPlan}
      getItemLabel={(id) => tasks[id] ?? id}
      className="grid w-full max-w-xl items-start gap-6 sm:grid-cols-2"
    >
      {lists.map(({ id: list, label, empty }) => (
        <section key={list} className="flex flex-col gap-2">
          <h3 className="font-medium text-sm">
            {label} <span className="text-muted-foreground tabular-nums">{plan[list].length}</span>
          </h3>
          <SortableList id={list} label={label} variant="separated" empty={empty}>
            {(id) => (
              <SortableItem value={id}>
                <SortableHandle />
                {tasks[id]}
              </SortableItem>
            )}
          </SortableList>
        </section>
      ))}
    </SortableGroup>
  );
}
