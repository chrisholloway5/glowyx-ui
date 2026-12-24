"use client";

import { SidebarToggleIcon, Toggle, WrapToggleIcon } from "glowyx-ui";
import { useState } from "react";

const lines = [
  "09:14 Connected to the printer in the front office",
  "09:15 Sent 12 labels to tray 2, and the last 2 of them once more after a paper jam",
];

export default function LayoutToggleIconsPanels() {
  const [files, setFiles] = useState(true);
  const [log, setLog] = useState(true);
  const [wrap, setWrap] = useState(false);
  return (
    <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground text-sm">
      <div className="flex justify-end gap-1 border-border border-b p-1">
        <Toggle size="icon" aria-label="Files" pressed={files} onPressedChange={setFiles}>
          <SidebarToggleIcon />
        </Toggle>
        <Toggle size="icon" aria-label="Log" pressed={log} onPressedChange={setLog}>
          <SidebarToggleIcon side="bottom" />
        </Toggle>
        <Toggle size="icon" aria-label="Wrap lines" pressed={wrap} onPressedChange={setWrap}>
          <WrapToggleIcon />
        </Toggle>
      </div>
      <div className="flex h-32">
        {files && (
          <ul className="w-28 shrink-0 space-y-2 border-border border-e p-3 text-muted-foreground">
            <li>labels.csv</li>
            <li>layout.svg</li>
          </ul>
        )}
        <p className="min-w-0 flex-1 p-3">24 labels are ready to print.</p>
      </div>
      {log && (
        // A box that scrolls can be reached with Tab, and has a name.
        <section
          aria-label="Log"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways.
          tabIndex={0}
          className="relative overflow-x-auto border-border border-t p-3 font-mono text-xs leading-6 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
        >
          {lines.map((line) => (
            <p key={line} className={wrap ? "wrap-break-word" : "whitespace-nowrap"}>
              {line}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
