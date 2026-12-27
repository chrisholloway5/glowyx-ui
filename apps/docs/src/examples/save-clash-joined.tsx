"use client";

import { SaveClash } from "glowyx-ui";

export default function SaveClashJoined() {
  return (
    <SaveClash
      className="w-full max-w-md"
      their={{ name: "Ben" }}
      fields={[
        { name: "title", label: "Title", base: "Plan", mine: "Summer plan", theirs: "Plan" },
        { name: "tags", label: "Tags", base: [], mine: [], theirs: ["urgent"] },
        { name: "price", label: "Price", base: 40, mine: 45, theirs: 48 },
      ]}
      onResolve={() => {}}
    />
  );
}
