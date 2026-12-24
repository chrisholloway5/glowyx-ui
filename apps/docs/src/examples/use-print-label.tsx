"use client";

import { Button, usePrint } from "glowyx-ui";
import { useRef } from "react";

export default function UsePrintLabel() {
  const label = useRef<HTMLDivElement>(null);
  const { print } = usePrint(label, { title: "Label 7", page: "80mm auto", margin: "4mm" });
  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={label}
        className="w-64 max-w-full rounded-md border border-border border-dashed p-4 text-sm print:w-auto print:border-0 print:p-0"
      >
        <p className="text-muted-foreground text-xs">Shelf 7, keep dry</p>
        <p className="mt-1 font-semibold text-2xl">Plum jam</p>
        <p className="mt-1">Filled on 12 September 2026. Best before September 2028.</p>
      </div>
      <Button variant="outline" onClick={() => print()}>
        Print the label
      </Button>
    </div>
  );
}
