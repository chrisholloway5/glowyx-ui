"use client";

import { Button, RightsTable, type RightsValue } from "glowyx-ui";
import { useState } from "react";

const roles = [
  { id: "seller", label: "Seller" },
  { id: "manager", label: "Manager", above: "seller" },
];
const groups = [
  {
    id: "orders",
    label: "Orders",
    rights: [
      { id: "see", label: "See orders" },
      { id: "refund", label: "Refund an order", needs: ["see"] },
    ],
  },
];
const stored: RightsValue = { seller: { see: "allow" } };

export default function RightsTableReview() {
  const [saved, setSaved] = useState(stored);
  const [value, setValue] = useState(stored);
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <RightsTable
        roles={roles}
        groups={groups}
        value={value}
        onValueChange={setValue}
        saved={saved}
      />
      <Button onClick={() => setSaved(value)}>Save rights</Button>
    </div>
  );
}
