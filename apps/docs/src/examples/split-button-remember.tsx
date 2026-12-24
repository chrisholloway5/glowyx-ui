"use client";

import { MenuRadioItem, SplitButton, SplitButtonAction, SplitButtonMenu } from "glowyx-ui";
import { useState } from "react";

const ways = {
  merge: { label: "Merge", hint: "Keeps every change as it was made." },
  squash: { label: "Squash and merge", hint: "Makes one change of them all." },
  rebase: { label: "Rebase and merge", hint: "Puts them one by one on top." },
};
type Way = keyof typeof ways;

export default function SplitButtonRemember() {
  const [way, setWay] = useState<Way>("squash");
  const [merging, setMerging] = useState(false);

  return (
    <SplitButton
      aria-label="Merge the changes"
      items={{
        merge: ways.merge.label,
        squash: ways.squash.label,
        rebase: ways.rebase.label,
      }}
      value={way}
      onValueChange={(next) => setWay(next as Way)}
      loading={merging}
    >
      <SplitButtonAction
        onClick={() => {
          setMerging(true);
          // Stands in for a request to your server.
          setTimeout(() => setMerging(false), 1500);
        }}
      />
      <SplitButtonMenu label="Ways to merge">
        {Object.entries(ways).map(([value, { label, hint }]) => (
          <MenuRadioItem key={value} value={value} closeOnClick>
            <span className="flex flex-col">
              {label}
              <span className="text-muted-foreground text-xs">{hint}</span>
            </span>
          </MenuRadioItem>
        ))}
      </SplitButtonMenu>
    </SplitButton>
  );
}
