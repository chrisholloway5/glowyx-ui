"use client";

import { Button, ConfirmDialog } from "glowyx-ui";
import { useState } from "react";

const newCode = () => Math.random().toString(36).slice(2, 10);

export default function ConfirmComponent() {
  const [code, setCode] = useState("7q2mn8vx");

  return (
    <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-3">
      <div className="grid min-w-0 gap-0.5 text-sm">
        <span className="font-medium">Invite link</span>
        <output className="wrap-anywhere text-muted-foreground">example.com/join/{code}</output>
      </div>
      <ConfirmDialog
        title="Make a new invite link?"
        description="The old one stops working at once. Whoever has joined already stays."
        action="Make a new link"
        onConfirm={() => setCode(newCode())}
      >
        <Button size="sm" variant="outline">
          New link
        </Button>
      </ConfirmDialog>
    </div>
  );
}
