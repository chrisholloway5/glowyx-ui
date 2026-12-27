"use client";

import { Checkbox, useBoxSelect } from "glowyx-ui";
import { useState } from "react";

const files = ["Brief.pdf", "Budget.xlsx", "Plan.png", "Notes.md", "Contract.pdf", "Photo.jpg"];

export default function UseBoxSelectBasic() {
  const [chosen, setChosen] = useState<string[]>([]);
  const { rect, boxProps } = useBoxSelect({ onSelect: (ids) => setChosen(ids) });

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div
        {...boxProps}
        className="relative grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-6 rounded-xl border border-border bg-muted p-6"
      >
        {files.map((file) => (
          // The checkbox is the way for the keyboard and for a finger.
          <label
            key={file}
            data-id={file}
            className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-card-foreground text-sm"
          >
            <Checkbox
              checked={chosen.includes(file)}
              onCheckedChange={(checked) =>
                setChosen((now) =>
                  checked ? [...now, file] : now.filter((other) => other !== file),
                )
              }
            />
            {file}
          </label>
        ))}
        {rect && (
          <div
            className="pointer-events-none absolute rounded-sm border border-primary bg-primary/20"
            style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
          />
        )}
      </div>
      {/* The number is said at the end of a box, not at every step. */}
      <p role="status" className="text-muted-foreground text-sm">
        {rect ? "Choosing" : `${chosen.length} of ${files.length} chosen`}
      </p>
    </div>
  );
}
