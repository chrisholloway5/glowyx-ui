"use client";

import { Button, DialogHost, promptText } from "glowyx-ui";
import { useState } from "react";

const others = ["floor-plan.pdf", "invoice.pdf"];

export default function ConfirmPrompt() {
  const [name, setName] = useState("budget.xlsx");

  async function rename() {
    const next = await promptText({
      title: "Rename file",
      label: "File name",
      defaultValue: name,
      select: "stem",
      action: "Rename",
      required: true,
      validate: (text) => (others.includes(text) ? "Another file has this name." : null),
    });
    if (next !== null) setName(next);
  }

  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-3">
      <span className="min-w-0 wrap-anywhere text-sm">{name}</span>
      <Button size="sm" variant="outline" onClick={rename}>
        Rename
      </Button>
      <DialogHost />
    </div>
  );
}
