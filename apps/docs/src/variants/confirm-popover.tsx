"use client";

import { Button, ConfirmPopover, ConfirmPopoverContent, ConfirmPopoverTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type confirmPopover from "../content/items/confirm-popover.ts";

/** Closed until it is pressed, as all that keeps the focus: an open one hides the page from screen readers. */
export default function ConfirmPopoverVariant({
  variant,
  side,
  icon,
}: CombinationOf<typeof confirmPopover>) {
  const words =
    variant === "destructive"
      ? { action: "Remove", title: "Remove Mara?", description: "She loses access." }
      : { action: "Send", title: "Send a reminder?", description: "It goes to 12 people." };
  return (
    <ConfirmPopover onConfirm={() => {}}>
      <ConfirmPopoverTrigger render={<Button size="sm" variant="outline" />}>
        {words.action}, {side}
        {icon === "without" && ", no icon"}
      </ConfirmPopoverTrigger>
      <ConfirmPopoverContent
        side={side}
        variant={variant}
        {...words}
        {...(icon === "without" && { icon: null })}
      />
    </ConfirmPopover>
  );
}
