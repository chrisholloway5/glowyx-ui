"use client";

import { Field, FieldLabel, SaveStatus, Switch, useOptimisticValue } from "glowyx-ui";
import { useState } from "react";

/** Stands for a server that refuses to switch it on. */
async function saveOrders(open: boolean) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (open) throw new Error("Add your opening hours first");
}

export default function SaveStatusSwitch() {
  const [saved, setSaved] = useState(false);
  // Not useAutosave: a switch that stays on although nothing was saved would lie. This hook shows the
  // new state at once, and takes it back when saving fails.
  const orders = useOptimisticValue({
    value: saved,
    onCommit: async (open) => {
      await saveOrders(open);
      setSaved(open);
    },
  });
  const status = orders.pending ? "saving" : orders.error ? "error" : "idle";
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>
        <Switch checked={orders.value} onCheckedChange={orders.set} />
        Take orders online
      </FieldLabel>
      {/* The switch itself is the way to try again, so there is no button. */}
      <SaveStatus
        size="sm"
        status={status}
        labels={{ error: orders.error instanceof Error ? orders.error.message : "Not saved" }}
        className="min-h-5 ps-12"
      />
    </Field>
  );
}
