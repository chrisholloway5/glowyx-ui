"use client";

import { InfoTip, InfoTipLabel, Label } from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type infoTip from "../content/items/info-tip.ts";

/** Room for the popup where it opens. */
const rooms = {
  top: "justify-center pt-14 pb-2",
  right: "justify-start px-4 py-4",
  bottom: "justify-center pt-2 pb-14",
  left: "justify-end px-4 py-4",
};

export default function InfoTipVariant({
  trigger,
  size,
  tone,
  side,
  state,
}: CombinationOf<typeof infoTip>) {
  const cell = useRef<HTMLDivElement>(null);
  const isOpen = state === "open";
  const placed = { side, container: cell, ...(isOpen && { open: true }) };
  const words = "Eleven digits.";
  const tip =
    trigger === "word" ? (
      <p className="text-sm">
        {!isOpen && "with "}
        <InfoTip text="VAT" {...placed}>
          {words}
        </InfoTip>
      </p>
    ) : (
      <InfoTipLabel>
        {!isOpen && <Label render={<span />}>Tax number</Label>}
        <InfoTip label="About the tax number" size={size} tone={tone} {...placed}>
          {words}
        </InfoTip>
      </InfoTipLabel>
    );
  // An open one stands in the drawing itself, with room for it on its side. It is a picture only:
  // held open for ever, it would close and take the focus back whenever Tab came by.
  return (
    <div
      ref={cell}
      inert={isOpen || undefined}
      className={isOpen ? `relative flex w-60 ${rooms[side]}` : "relative"}
    >
      {tip}
    </div>
  );
}
