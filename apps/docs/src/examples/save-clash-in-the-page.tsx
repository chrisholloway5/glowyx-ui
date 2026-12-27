"use client";

import { SaveClash } from "glowyx-ui";

export default function SaveClashInThePage() {
  return (
    <SaveClash
      className="w-full max-w-md"
      deleted
      headingLevel={3}
      their={{ name: "Ben" }}
      fields={[{ name: "title", label: "Title", base: "Plan", mine: "Summer plan", theirs: null }]}
      onResolve={() => {}}
      onCancel={() => {}}
    />
  );
}
