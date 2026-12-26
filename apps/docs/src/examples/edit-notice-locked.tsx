"use client";

import { EditNotice, Label, Textarea } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a server that needs a moment. */
const wait = () => new Promise((resolve) => setTimeout(resolve, 800));

export default function EditNoticeLocked() {
  const [locked, setLocked] = useState(true);
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-lg border border-border">
      <EditNotice
        variant="bar"
        className="border-t-0"
        status={locked ? "locked" : null}
        people={[{ id: "ben", name: "Ben Okoro" }]}
        onRequest={wait}
        onTakeOver={async () => {
          await wait();
          setLocked(false);
        }}
      />
      <Label className="flex flex-col items-stretch p-4">
        Notes for the driver
        <Textarea
          readOnly={locked}
          className="w-full"
          defaultValue="Ring at the side door. The lift is out of order."
        />
      </Label>
    </div>
  );
}
