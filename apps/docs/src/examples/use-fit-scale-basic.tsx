"use client";

import { Badge, Separator, useFitScale } from "glowyx-ui";
import { useRef } from "react";

/** The page is laid out in this size, whatever the room: all in px, like a picture of it. */
const WIDTH = 720;
const HEIGHT = 450;

const lines = [
  { what: "Repair of the roof", price: "€ 1,240.00" },
  { what: "New gutters, 14 metres", price: "€ 392.00" },
  { what: "Travel", price: "€ 45.00" },
];

export default function UseFitScaleBasic() {
  const box = useRef<HTMLDivElement>(null);
  const scale = useFitScale(box, WIDTH, { initialWidth: 448 });

  return (
    <div
      ref={box}
      role="img"
      aria-label="Preview of the invoice, as it will be printed"
      className="relative w-full max-w-md overflow-hidden rounded-lg bg-card ring-1 ring-border"
      style={{ aspectRatio: WIDTH / HEIGHT }}
    >
      <div
        className="absolute start-0 top-0 flex origin-top-left flex-col p-[48px] text-[16px] leading-[24px] text-card-foreground rtl:origin-top-right"
        style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})` }}
      >
        <div className="flex items-start justify-between">
          <p className="font-semibold text-[30px] leading-[36px]">Invoice 2026-118</p>
          <Badge variant="secondary">Draft</Badge>
        </div>
        <p className="mt-[8px] text-muted-foreground">Due within 30 days</p>
        <Separator className="my-[32px]" />
        {lines.map(({ what, price }) => (
          <p key={what} className="flex justify-between py-[8px] text-[18px]">
            <span>{what}</span>
            <span className="tabular-nums">{price}</span>
          </p>
        ))}
        <p className="mt-auto flex justify-between border-border border-t pt-[16px] font-semibold text-[20px]">
          <span>Total</span>
          <span className="tabular-nums">€ 1,677.00</span>
        </p>
      </div>
    </div>
  );
}
