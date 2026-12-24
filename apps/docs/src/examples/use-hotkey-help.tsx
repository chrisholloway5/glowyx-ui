"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  hotkeyParts,
  isApple,
  Kbd,
  useHotkey,
  useHydrated,
} from "glowyx-ui";
import { useState } from "react";

// One list for the hook and for the help, so that the help is always right.
const shortcuts = {
  zoomIn: { keys: "mod+up", label: "Zoom in" },
  zoomOut: { keys: "mod+down", label: "Zoom out" },
  help: { keys: "?", label: "Show the shortcuts" },
};

export default function UseHotkeyHelp() {
  const [zoom, setZoom] = useState(100);
  const [open, setOpen] = useState(false);
  const platform = useHydrated() && isApple() ? "apple" : "other";

  // Zooming goes on while the keys are held.
  useHotkey(shortcuts.zoomIn.keys, () => setZoom((now) => Math.min(200, now + 10)), {
    repeat: true,
  });
  useHotkey(shortcuts.zoomOut.keys, () => setZoom((now) => Math.max(50, now - 10)), {
    repeat: true,
  });
  useHotkey(shortcuts.help.keys, () => setOpen(true));

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" onClick={() => setZoom(Math.max(50, zoom - 10))}>
        Zoom out
      </Button>
      <output className="min-w-12 text-center text-sm tabular-nums">{zoom}%</output>
      <Button variant="outline" onClick={() => setZoom(Math.min(200, zoom + 10))}>
        Zoom in
      </Button>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Shortcuts
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Shortcuts</DialogTitle>
          </DialogHeader>
          <dl className="divide-y divide-border text-sm">
            {Object.values(shortcuts).map(({ keys, label }) => (
              <div key={keys} className="flex items-center justify-between gap-4 py-2">
                <dt>{label}</dt>
                <dd className="flex gap-1">
                  {hotkeyParts(keys, platform).map((part) => (
                    <Kbd key={part}>{part}</Kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}
