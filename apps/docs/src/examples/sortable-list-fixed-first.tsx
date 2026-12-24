"use client";

import { SortableHandle, SortableItem, SortableList } from "glowyx-ui";
import { useState } from "react";

const columns: Record<string, string> = {
  name: "Name",
  status: "Status",
  owner: "Owner",
  due: "Due date",
  budget: "Budget",
};

export default function SortableListFixedFirst() {
  const [order, setOrder] = useState(["name", "status", "owner", "due", "budget"]);
  return (
    <SortableList
      label="Columns of the table"
      value={order}
      onValueChange={setOrder}
      getItemLabel={(id) => columns[id] ?? id}
      isItemDisabled={(id) => id === "name"}
      labels={{ fixed: "Always the first column" }}
      size="sm"
      className="max-w-xs"
    >
      {(id) => (
        <SortableItem value={id}>
          <SortableHandle />
          {columns[id]}
        </SortableItem>
      )}
    </SortableList>
  );
}
