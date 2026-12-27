"use client";

import { type AccessLink, AccessList, AccessListLink } from "glowyx-ui";
import { useState } from "react";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
];

export default function AccessListWithLink() {
  const [link, setLink] = useState<AccessLink>({
    right: "view",
    url: "https://example.com/share/q3-plan",
    until: "2027-05-03",
  });
  return (
    <div className="flex w-full flex-col gap-4">
      <AccessListLink link={link} rights={rights} onLinkChange={setLink} locale="en-US" />
      <AccessList
        entries={[{ id: "ana", kind: "person", name: "Ana Silva", right: "edit" }]}
        rights={rights}
        readOnly
      />
    </div>
  );
}
