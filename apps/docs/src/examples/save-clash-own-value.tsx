"use client";

import { Input, SaveClash } from "glowyx-ui";

export default function SaveClashOwnValue() {
  return (
    <SaveClash
      className="w-full max-w-md"
      their={{ name: "Mia" }}
      fields={[
        {
          name: "title",
          label: "Title",
          base: "Plan",
          mine: "Summer plan",
          theirs: "Plan for May",
          edit: ({ value, onValueChange }) => (
            <Input
              aria-label="New title"
              value={String(value)}
              onChange={(event) => onValueChange(event.target.value)}
            />
          ),
        },
      ]}
      onResolve={() => {}}
    />
  );
}
