"use client";

import { Button, ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";
import { PanelLeft } from "lucide-react";
import { useState } from "react";

const chapters = ["Before you go", "The first day", "Over the pass", "Coming home"];

export default function ResizablePanelsFolding() {
  const [open, setOpen] = useState(true);
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-border text-sm">
      <div className="border-border border-b p-1.5">
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={open}
          onClick={() => setOpen((shown) => !shown)}
        >
          <PanelLeft aria-hidden="true" className="rtl:-scale-x-100" />
          Chapters
        </Button>
      </div>
      <ResizablePanels className="h-56">
        <ResizablePanel
          id="chapters"
          defaultSize={160}
          minSize={112}
          maxSize="60%"
          collapsible
          open={open}
          onOpenChange={setOpen}
        >
          <ul className="p-1.5">
            {chapters.map((chapter) => (
              <li key={chapter}>
                <a
                  href={`#${chapter.toLowerCase().replaceAll(" ", "-")}`}
                  className="wrap-break-word block rounded-md p-2 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  {chapter}
                </a>
              </li>
            ))}
          </ul>
        </ResizablePanel>
        <ResizableHandle label="Resize the chapters" />
        <ResizablePanel id="text" minSize={96}>
          <p className="wrap-break-word p-4 leading-6">
            The path is dry until June. Pull the line to the edge and the chapters close; the button
            brings them back as wide as they were.
          </p>
        </ResizablePanel>
      </ResizablePanels>
    </div>
  );
}
