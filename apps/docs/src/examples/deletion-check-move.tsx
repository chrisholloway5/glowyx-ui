"use client";

import { Button, DeletionCheck, Input } from "glowyx-ui";

export default function DeletionCheckMove() {
  return (
    <DeletionCheck
      thing={{ name: "Sales team", kind: "team" }}
      confirmText="Sales team"
      locale="en-US"
      check={async () => ({
        blockers: [],
        links: [
          {
            kind: "deal",
            label: "open deals",
            count: 234,
            examples: [
              { id: "1", title: "Nordwind renewal" },
              { id: "2", title: "Harbour licences" },
            ],
            ways: ["move", "delete"],
          },
        ],
      })}
      movePicker={(_, onChoose) => (
        <Input
          aria-label="Move the deals to"
          placeholder="Another team"
          onValueChange={(value) => onChoose(value.trim() || null)}
        />
      )}
      onDelete={() => new Promise((done) => setTimeout(done, 600))}
    >
      <Button variant="outline">Delete team</Button>
    </DeletionCheck>
  );
}
