"use client";

import { ScrollBox, StickyCard, StickyCards } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type stickyCards from "../content/items/sticky-cards.ts";

const peeks = { none: 0, small: 8, large: 28 };

/** Each in a small box that scrolls, up to where the last card lies on the others. */
export default function StickyCardsVariant({ recede, peek }: CombinationOf<typeof stickyCards>) {
  const ref = useRef<HTMLElement>(null);
  const room = peeks[peek];
  useEffect(() => {
    ref.current?.scrollTo({ top: 208 - 2 * room, behavior: "instant" });
  }, [room]);
  return (
    <ScrollBox
      ref={ref}
      axis="y"
      label={`Three cards, ${recede}, ${peek}`}
      className="h-52 w-60 rounded-md border border-border bg-background [--glowyx-sticky-top:0px]"
    >
      <StickyCards recede={recede} peek={room} top={16} gap={24} className="px-4 pt-4 pb-28">
        {["Mix", "Wait", "Bake"].map((title) => (
          <StickyCard key={title}>
            <p className="h-20 rounded-lg border border-border bg-card px-3 py-1 font-medium text-card-foreground text-sm">
              {title}
            </p>
          </StickyCard>
        ))}
      </StickyCards>
    </ScrollBox>
  );
}
