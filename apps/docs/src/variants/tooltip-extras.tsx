"use client";

import {
  Button,
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipShortcut,
  TooltipTitle,
  TooltipTrigger,
} from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type tooltipExtras from "../content/items/tooltip-extras.ts";

export default function TooltipExtrasVariant({
  content,
  variant,
  size,
  arrow,
}: CombinationOf<typeof tooltipExtras>) {
  const cell = useRef<HTMLDivElement>(null);
  return (
    // The tooltip stands in the drawing itself, above the button, and scrolls with it.
    <div ref={cell} className="relative flex w-56 justify-center pt-20">
      <Tooltip open>
        <TooltipTrigger render={<Button size="sm" variant="outline" />}>
          {variant} {size}
          {arrow && " arrow"}
          {content !== "text" && (content === "shortcut" ? " keys" : " title")}
        </TooltipTrigger>
        <TooltipContent container={cell} variant={variant} size={size}>
          {content === "title-and-text" && <TooltipTitle>Private link</TooltipTitle>}
          {content === "title-and-text" ? "Only your team can open it." : "Copy the link"}
          {content === "shortcut" && <TooltipShortcut>Ctrl L</TooltipShortcut>}
          {arrow && <TooltipArrow />}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
