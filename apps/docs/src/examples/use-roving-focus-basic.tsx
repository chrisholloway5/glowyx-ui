"use client";

import { useRovingFocus } from "glowyx-ui";
import { useState } from "react";

const projects = [
  { id: "kiln", name: "Winter kiln", note: "Firing on Friday" },
  { id: "garden", name: "Herb garden", note: "Seeds are here" },
  { id: "shelf", name: "Oak shelf", note: "Second coat to do" },
  { id: "quilt", name: "Blue quilt", note: "Nine squares left" },
];

export default function UseRovingFocusBasic() {
  const [opened, setOpened] = useState("none yet");
  const { rootProps, itemProps } = useRovingFocus();
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      {/* The padding leaves room for the focus ring, which a box that scrolls would cut. */}
      <div
        role="toolbar"
        aria-label="Projects"
        className="flex gap-3 overflow-x-auto p-1.5"
        {...rootProps}
      >
        {projects.map(({ id, name, note }) => (
          <button
            key={id}
            type="button"
            className="min-w-36 flex-1 cursor-pointer rounded-xl border border-border bg-card p-4 text-start text-card-foreground text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            onClick={() => setOpened(name)}
            {...itemProps(id)}
          >
            <span className="block font-medium">{name}</span>
            <span className="mt-1 block text-muted-foreground">{note}</span>
          </button>
        ))}
      </div>
      <p className="px-1.5 text-muted-foreground text-sm">Opened: {opened}</p>
    </div>
  );
}
