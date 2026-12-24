"use client";

import { InlineEdit } from "glowyx-ui";

const taken = ["Orchard", "Greenhouse"];

/** Stands in for a request to your server. */
async function rename(name: string) {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  if (taken.includes(name)) throw new Error(`There is a bed called ${name} already.`);
}

export default function InlineEditSaving() {
  return (
    <div className="w-full max-w-sm">
      <InlineEdit
        label="name of the bed"
        defaultValue="Herbs"
        onSave={rename}
        validate={(name) => (name.trim() ? null : "Give the bed a name.")}
      />
      <p className="mt-1 text-muted-foreground text-sm">
        Call it Orchard to see what happens when saving fails.
      </p>
    </div>
  );
}
