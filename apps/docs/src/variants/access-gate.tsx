"use client";

import { AccessGate, AccessProvider, Button } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/access-gate.ts";

export default function AccessGateVariant({ refused }: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <AccessProvider check={() => "Only owners"}>
        <AccessGate can="invoice.delete" refused={refused}>
          <Button>Delete invoice</Button>
        </AccessGate>
      </AccessProvider>
    </div>
  );
}
