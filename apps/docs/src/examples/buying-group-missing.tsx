"use client";

import { BuyingGroup } from "glowyx-ui";
import { useState } from "react";

const parts = [
  { id: "decides", label: "Decides", needed: true },
  { id: "pays", label: "Pays", needed: true },
  { id: "blocks", label: "Blocks" },
];

export default function BuyingGroupMissing() {
  const [asked, setAsked] = useState<string>();
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <BuyingGroup
        view="list"
        locale="en-US"
        parts={parts}
        people={[
          {
            id: "rae",
            name: "Rae Nowak",
            title: "Head of purchasing",
            part: "blocks",
            stance: "against",
          },
        ]}
        onAdd={(part) => setAsked(part)}
      />
      {asked && <p role="status">Look for somebody who {asked}.</p>}
    </div>
  );
}
