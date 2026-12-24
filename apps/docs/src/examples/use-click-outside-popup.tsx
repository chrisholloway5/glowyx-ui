"use client";

import {
  Button,
  Field,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useClickOutside,
} from "glowyx-ui";
import { useRef, useState } from "react";

const sizes = [
  { value: "a5", label: "A5" },
  { value: "a4", label: "A4" },
  { value: "a3", label: "A3" },
];

export default function UseClickOutsidePopup() {
  const [open, setOpen] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  // The list of the Select stands at the end of the page. With insideProps it counts as inside.
  const insideProps = useClickOutside(box, () => setOpen(false), { enabled: open });

  return (
    <div className="flex min-h-56 w-full items-start justify-center">
      <div ref={box} {...insideProps} className="w-full max-w-xs">
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          Print options
        </Button>
        {open && (
          <div className="mt-2 rounded-lg border border-border bg-card p-4 text-card-foreground">
            <Field>
              <Select items={sizes} defaultValue="a4">
                <SelectFieldLabel>Paper</SelectFieldLabel>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sizes.map((size) => (
                    <SelectItem key={size.value} value={size.value}>
                      {size.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        )}
      </div>
    </div>
  );
}
