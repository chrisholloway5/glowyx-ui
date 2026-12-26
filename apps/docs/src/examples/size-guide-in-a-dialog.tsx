"use client";

import {
  Button,
  ChoiceChip,
  ChoiceChips,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  SizeGuide,
} from "glowyx-ui";
import { useState } from "react";

const measures = [
  { id: "waist", label: "Waist" },
  { id: "hips", label: "Hips" },
  { id: "leg", label: "Inside leg" },
];

const trousers = [
  { id: "36", labels: { EU: "36", UK: "8" }, measures: { waist: 68, hips: 94, leg: 78 } },
  { id: "38", labels: { EU: "38", UK: "10" }, measures: { waist: 72, hips: 98, leg: 78 } },
  { id: "40", labels: { EU: "40", UK: "12" }, measures: { waist: 76, hips: 102, leg: 79 } },
  { id: "42", labels: { EU: "42", UK: "14" }, measures: { waist: 81, hips: 107, leg: 79 } },
];

export default function SizeGuideInADialog() {
  const [size, setSize] = useState<string | null>("38");
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <div className="flex w-full items-center justify-between gap-3">
        <span id="trouser-size" className="font-medium text-sm">
          Size
        </span>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="link" size="sm" className="px-0" />}>
            Size guide
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Size guide for trousers</DialogTitle>
            </DialogHeader>
            <SizeGuide
              sizes={trousers}
              measures={measures}
              value={size}
              onValueChange={(next) => {
                setSize(next);
                setOpen(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
      <ChoiceChips aria-labelledby="trouser-size" value={size} onValueChange={setSize}>
        {trousers.map(({ id }) => (
          <ChoiceChip key={id} value={id}>
            {id}
          </ChoiceChip>
        ))}
      </ChoiceChips>
    </div>
  );
}
