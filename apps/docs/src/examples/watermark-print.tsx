"use client";

import { Button, Watermark } from "glowyx-ui";

export default function WatermarkPrint() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <Watermark
        text="Copy"
        print="only"
        size="lg"
        className="w-full rounded-lg border border-border bg-card p-6 text-card-foreground text-sm"
      >
        <h3 className="mb-3 font-semibold text-base">Receipt 2041</h3>
        <p>Two adult tickets, harbour tour, 14:30.</p>
        <p className="mt-1 text-muted-foreground">Paid by card on 12 June.</p>
      </Watermark>
      <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
        Print the receipt
      </Button>
    </div>
  );
}
