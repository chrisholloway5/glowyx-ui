"use client";

import { AccessGate, AccessProvider, Button } from "glowyx-ui";

const mine = new Set(["invoice.see"]);

export default function AccessGateBasic() {
  return (
    <AccessProvider check={(can) => mine.has(can)}>
      <div className="flex flex-wrap gap-2">
        <AccessGate can="invoice.see">
          <Button variant="outline">Open invoice</Button>
        </AccessGate>
        <AccessGate can="invoice.delete">
          <Button variant="destructive">Delete invoice</Button>
        </AccessGate>
      </div>
    </AccessProvider>
  );
}
