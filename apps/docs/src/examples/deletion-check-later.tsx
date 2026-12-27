"use client";

import { Button, DeletionCheck } from "glowyx-ui";

export default function DeletionCheckLater() {
  return (
    <DeletionCheck
      thing={{ name: "Payroll 2030", kind: "record" }}
      locale="en-GB"
      timeZone="UTC"
      check={async () => ({ blockers: [], links: [], allowedFrom: "2041-01-01T00:00:00Z" })}
      onDelete={() => {}}
    >
      <Button variant="outline">Delete record</Button>
    </DeletionCheck>
  );
}
