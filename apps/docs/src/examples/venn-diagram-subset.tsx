"use client";

import { VennDiagram } from "glowyx-ui";
import { useState } from "react";

export default function VennDiagramSubset() {
  const [part, setPart] = useState<string | null>("visitors&members");
  return (
    <VennDiagram
      sets={[
        { id: "visitors", label: "Visitors", size: 9200 },
        { id: "members", label: "Members", size: 2300 },
      ]}
      overlaps={[{ sets: ["visitors", "members"], size: 2300 }]}
      partLabel={(labels) => (labels.length > 1 ? "Members" : "Visitors without an account")}
      showValues="share"
      value={part}
      onValueChange={setPart}
      countHeader="People"
      label="Members among the visitors"
      locale="en-US"
      size="sm"
      className="w-full max-w-md"
    />
  );
}
