"use client";

import {
  SetupChecklist,
  SetupChecklistAction,
  SetupChecklistContent,
  SetupChecklistHeader,
  SetupChecklistItem,
} from "glowyx-ui";
import { useState } from "react";

export default function SetupChecklistSequential() {
  const [done, setDone] = useState<string[]>([]);

  return (
    <SetupChecklist className="w-full max-w-lg" value={done} sequential progress="ring">
      <SetupChecklistHeader description="It takes about ten minutes.">
        Use your own domain
      </SetupChecklistHeader>
      <SetupChecklistItem id="domain" title="Enter the domain">
        <SetupChecklistContent>
          <p>One that you own already, such as shop.example.</p>
          <SetupChecklistAction onClick={() => setDone(["domain"])}>Enter it</SetupChecklistAction>
        </SetupChecklistContent>
      </SetupChecklistItem>
      <SetupChecklistItem id="records" title="Copy two records to your provider">
        <SetupChecklistContent>
          <p>They show that the domain is yours. It can take an hour until we see them.</p>
          <SetupChecklistAction onClick={() => setDone(["domain", "records"])}>
            Check the records
          </SetupChecklistAction>
        </SetupChecklistContent>
      </SetupChecklistItem>
      <SetupChecklistItem
        id="live"
        title="Switch the shop over"
        disabledReason="Only the owner of the shop can do this"
      />
    </SetupChecklist>
  );
}
