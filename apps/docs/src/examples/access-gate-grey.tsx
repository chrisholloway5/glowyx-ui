"use client";

import { AccessGate, AccessProvider, Button } from "glowyx-ui";

export default function AccessGateGrey() {
  return (
    <AccessProvider
      check={() =>
        new Promise((answer) => setTimeout(() => answer("Only owners can delete invoices"), 800))
      }
    >
      <AccessGate can="invoice.delete" refused="disable">
        <Button variant="destructive">Delete invoice</Button>
      </AccessGate>
    </AccessProvider>
  );
}
