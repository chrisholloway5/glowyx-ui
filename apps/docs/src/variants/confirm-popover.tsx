"use client";

import { Button, ConfirmPopover, ConfirmPopoverContent, ConfirmPopoverTrigger } from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type confirmPopover from "../content/items/confirm-popover.ts";

/** The room that the popover takes beside its trigger. */
const room = {
  top: { alignItems: "end" },
  bottom: { alignItems: "start" },
  left: { alignItems: "center", paddingLeft: "19rem" },
  right: { alignItems: "center", paddingRight: "19rem" },
};

export default function ConfirmPopoverVariant({
  variant,
  side,
  icon,
}: CombinationOf<typeof confirmPopover>) {
  const cell = useRef<HTMLDivElement>(null);
  return (
    // An open one is only looked at here: each would take the focus from the next.
    <div inert className="max-w-full overflow-x-auto">
      <div
        ref={cell}
        className="relative flex h-48 w-[26rem] justify-center p-1"
        style={room[side]}
      >
        <ConfirmPopover open onConfirm={() => {}}>
          <ConfirmPopoverTrigger render={<Button size="sm" variant="outline" />}>
            {variant === "destructive" ? "Remove" : "Send"}, {side}
            {icon === "without" && ", no icon"}
          </ConfirmPopoverTrigger>
          <ConfirmPopoverContent
            container={cell}
            side={side}
            collisionAvoidance={{ side: "none", align: "none" }}
            className="max-h-none"
            variant={variant}
            title={variant === "destructive" ? "Remove Mara?" : "Send a reminder?"}
            description={variant === "destructive" ? "She loses access." : "It goes to 12 people."}
            action={variant === "destructive" ? "Remove" : "Send"}
            {...(icon === "without" && { icon: null })}
          />
        </ConfirmPopover>
      </div>
    </div>
  );
}
