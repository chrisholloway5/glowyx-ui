"use client";

import { EditConflictDialog, type EditConflictField, EditNotice } from "glowyx-ui";
import { useState } from "react";

const fields: EditConflictField[] = [
  {
    name: "title",
    label: "Title",
    base: "Oak table",
    mine: "Oak table for six",
    theirs: "Round oak table",
  },
  {
    name: "price",
    label: "Price",
    base: 480,
    mine: 520,
    theirs: 450,
    render: (value) => `€${value}`,
  },
  {
    name: "text",
    label: "Description",
    base: "A table of solid oak.",
    mine: "",
    theirs: "A table of solid oak, oiled by hand. It seats six, and eight with a little goodwill.",
  },
  // Only one of the two changed these, so nobody is asked.
  { name: "stock", label: "In stock", base: 4, mine: 4, theirs: 3 },
  { name: "delivery", label: "Delivery", base: "2 weeks", mine: "10 days", theirs: "2 weeks" },
];

export default function EditNoticeConflict() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <EditNotice
        status={saved ? null : "changed"}
        people={[{ id: "ana", name: "Ana Silva" }]}
        onCompare={() => setOpen(true)}
      />
      <EditConflictDialog
        open={open}
        onOpenChange={setOpen}
        fields={fields}
        theirName="Ana"
        onResolve={async (values) => {
          await new Promise((resolve) => setTimeout(resolve, 600));
          setSaved(`${values.title}, €${values.price}`);
        }}
      />
      {saved && <p className="text-sm">Saved: {saved}</p>}
    </div>
  );
}
