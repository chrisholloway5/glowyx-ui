"use client";

import { SortableHandle, SortableItem, SortableList } from "glowyx-ui";
import { useState } from "react";

const reasons: Record<string, { title: string; note: string }> = {
  price: { title: "Price", note: "What it costs over two years" },
  battery: { title: "Battery", note: "Lasts a day without a charger" },
  weight: { title: "Weight", note: "Light enough to carry around" },
  repair: { title: "Repair", note: "Parts can be bought and replaced" },
};

export default function SortableListNumbered() {
  const [ranking, setRanking] = useState(["battery", "price", "repair", "weight"]);
  return (
    <SortableList
      label="What matters most to you"
      value={ranking}
      onValueChange={setRanking}
      getItemLabel={(id) => reasons[id]?.title ?? id}
      variant="separated"
      handle="item"
      numbered
      className="max-w-sm"
    >
      {(id) => (
        <SortableItem value={id}>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{reasons[id]?.title}</p>
            <p className="text-muted-foreground">{reasons[id]?.note}</p>
          </div>
          <SortableHandle />
        </SortableItem>
      )}
    </SortableList>
  );
}
