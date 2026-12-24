"use client";

import {
  Button,
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type popoverLayout from "../content/items/popover-layout.ts";

/** The room that the popover takes beside its trigger. */
const room = {
  top: { alignItems: "end" },
  bottom: { alignItems: "start" },
  left: { alignItems: "center", paddingLeft: "18rem" },
  right: { alignItems: "center", paddingRight: "18rem" },
};

/** By hand, because React 18 has no `inert` that is true. */
const makeInert = (box: HTMLElement | null) => {
  box?.setAttribute("inert", "");
};

export default function PopoverLayoutVariant({
  size,
  padding,
  arrow,
  side,
}: CombinationOf<typeof popoverLayout>) {
  const cell = useRef<HTMLDivElement>(null);
  return (
    // The popover stands in the drawing itself, and scrolls with it. It is a picture: it can't be closed.
    <div ref={makeInert} className="max-w-full overflow-x-auto">
      <div
        ref={cell}
        className="relative flex h-44 w-[25rem] justify-center p-1"
        style={room[side]}
      >
        <Popover open>
          <PopoverTrigger
            render={
              <Button size="sm" variant="outline" className={size === "trigger" ? "w-64" : ""} />
            }
          >
            {size}, {side}
            {arrow === "with" && ", arrow"}
            {padding === "none" && ", to the edge"}
          </PopoverTrigger>
          <PopoverContent
            container={cell}
            size={size}
            padding={padding}
            side={side}
            collisionAvoidance={{ side: "none", align: "none" }}
            initialFocus={false}
            className="max-h-none"
          >
            <PopoverHeader>
              <PopoverTitle>Shared with your team</PopoverTitle>
              <PopoverDescription>Your team can read this.</PopoverDescription>
            </PopoverHeader>
            {padding === "none" && <div className="h-6 shrink-0 bg-muted" />}
            {arrow === "with" && <PopoverArrow />}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
