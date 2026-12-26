"use client";

import {
  AnchoredToaster,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TooltipProvider,
  useAnchoredToast,
} from "glowyx-ui";
import { BellIcon, PinIcon } from "lucide-react";
import { useState } from "react";

const files = ["Budget", "Floor plan", "Guest list"];

export default function AnchoredToastRow() {
  // One hook for all of the buttons: each call says which one was pressed.
  const { show } = useAnchoredToast({ side: "left" });
  const [on, setOn] = useState<readonly string[]>([]);

  function toggle(button: Element, key: string, words: [on: string, off: string]) {
    const turnsOn = !on.includes(key);
    setOn(turnsOn ? [...on, key] : on.filter((other) => other !== key));
    show(turnsOn ? words[0] : words[1], {
      anchor: button,
      tone: turnsOn ? "success" : "default",
    });
  }

  return (
    <TooltipProvider>
      <Table className="max-w-md">
        <TableHeader>
          <TableRow>
            <TableHead>File</TableHead>
            <TableHead className="text-end">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {files.map((file) => (
            <TableRow key={file}>
              <TableCell>{file}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <IconButton
                    label={`Follow ${file}`}
                    size="sm"
                    aria-pressed={on.includes(`follow ${file}`)}
                    className="aria-pressed:text-primary"
                    onClick={(event) =>
                      toggle(event.currentTarget, `follow ${file}`, ["Following", "Not following"])
                    }
                  >
                    <BellIcon />
                  </IconButton>
                  <IconButton
                    label={`Pin ${file}`}
                    size="sm"
                    aria-pressed={on.includes(`pin ${file}`)}
                    className="aria-pressed:text-primary"
                    onClick={(event) =>
                      toggle(event.currentTarget, `pin ${file}`, ["Pinned", "Unpinned"])
                    }
                  >
                    <PinIcon />
                  </IconButton>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <AnchoredToaster />
    </TooltipProvider>
  );
}
