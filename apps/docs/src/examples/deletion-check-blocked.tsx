"use client";

import { Button, DeletionCheck } from "glowyx-ui";

export default function DeletionCheckBlocked() {
  return (
    <DeletionCheck
      thing={{ name: "Nordwind GmbH", kind: "customer" }}
      check={async () => ({
        blockers: [{ id: "bill", text: "Invoice 2041 is not paid yet" }],
        links: [],
      })}
      onArchive={() => {}}
      onDelete={() => {}}
    >
      <Button variant="outline">Delete customer</Button>
    </DeletionCheck>
  );
}
