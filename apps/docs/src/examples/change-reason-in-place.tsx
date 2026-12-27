"use client";

import { askReason, Button, DialogHost } from "glowyx-ui";
import { useState } from "react";

export default function ChangeReasonInPlace() {
  const [said, setSaid] = useState("");
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        onClick={async () => {
          const reason = await askReason({
            changes: [{ label: "Owner", before: "Mara Holt", after: "Ben Okoro" }],
          });
          setSaid(reason ? `Saved: ${reason.text}` : "Nothing was changed.");
        }}
      >
        Hand the account to Ben
      </Button>
      <p role="status">{said}</p>
      <DialogHost />
    </div>
  );
}
