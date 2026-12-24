"use client";

import { Input, Label, useTextFit } from "glowyx-ui";
import { useState } from "react";

export default function UseTextFitHeadline() {
  const [title, setTitle] = useState("Open studio");
  const { ref, size, fontSize, fits } = useTextFit({ min: 24, max: 120 });

  return (
    <div className="w-full max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor="studio-title">Title</Label>
        <Input
          id="studio-title"
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
        />
      </div>
      <div className="rounded-xl border border-border p-4">
        <p
          ref={ref}
          style={{ fontSize }}
          className={`font-semibold leading-tight ${fits ? "whitespace-nowrap" : "wrap-break-word"}`}
        >
          {title}
        </p>
      </div>
      <p className="text-muted-foreground text-sm tabular-nums">
        {size === null ? "Measuring" : `${Math.round(size)} px`}
        {fits ? "" : ", and still too long for one line"}
      </p>
    </div>
  );
}
