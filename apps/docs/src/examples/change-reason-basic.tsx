"use client";

import { Button, ChangeReasonDialog } from "glowyx-ui";

export default function ChangeReasonBasic() {
  return (
    <ChangeReasonDialog
      changes={[{ label: "Price of the desk", before: "€320", after: "€345" }]}
      reasons={[
        { id: "cost", label: "The supplier's price went up" },
        { id: "typo", label: "It was a typing mistake" },
        { id: "other", label: "Other", needsText: true },
      ]}
      onConfirm={() => new Promise((done) => setTimeout(done, 800))}
    >
      <Button variant="outline">Change price</Button>
    </ChangeReasonDialog>
  );
}
