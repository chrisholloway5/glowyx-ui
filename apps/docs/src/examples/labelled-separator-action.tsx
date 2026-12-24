"use client";

import { Separator, SeparatorLabel } from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";

const recent = ["Invoice 1042 was paid", "Ana joined the team"];
const earlier = [
  "The March report was sent",
  "Ben changed the billing address",
  "Invoice 1041 was paid",
  "The trial ended",
];

export default function LabelledSeparatorAction() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      <ul className="flex flex-col gap-3">
        {[...recent, ...(open ? earlier : [])].map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>
      <Separator>
        <SeparatorLabel
          render={<button type="button" aria-expanded={open} />}
          onClick={() => setOpen(!open)}
        >
          <ChevronDownIcon aria-hidden="true" className={open ? "rotate-180" : undefined} />
          <span>{open ? "Show fewer" : `Show ${earlier.length} more`}</span>
        </SeparatorLabel>
      </Separator>
    </div>
  );
}
