"use client";

import { Button, ConfirmDialog } from "glowyx-ui";
import { useState } from "react";

export default function ConfirmComponent() {
  const [members, setMembers] = useState(["Ada Lovelace", "Grace Hopper", "Mary Shelley"]);

  return (
    <ul className="w-full max-w-sm divide-y divide-border">
      {members.map((name) => (
        <li key={name} className="flex items-center justify-between gap-3 py-3">
          <span className="min-w-0 wrap-anywhere text-sm">{name}</span>
          <ConfirmDialog
            variant="destructive"
            title={`Remove ${name}?`}
            description="They lose access to every project of the team."
            action="Remove"
            onConfirm={() => setMembers((all) => all.filter((each) => each !== name))}
          >
            <Button size="sm" variant="outline" aria-label={`Remove ${name}`}>
              Remove
            </Button>
          </ConfirmDialog>
        </li>
      ))}
    </ul>
  );
}
