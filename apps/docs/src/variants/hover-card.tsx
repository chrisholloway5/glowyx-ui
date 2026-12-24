"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  HoverCard,
  HoverCardContent,
  HoverCardFacts,
  HoverCardHeader,
  HoverCardMedia,
  HoverCardTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type hoverCard from "../content/items/hover-card.ts";

const loads = {
  ready: undefined,
  loading: () => new Promise<never>(() => {}),
  error: () => Promise.reject(new Error("Not found")),
};

/** The trigger, named after what its card shows: the cards of a whole table can't be open at once. */
export default function HoverCardVariant({ layout, side, state }: CombinationOf<typeof hoverCard>) {
  return (
    <HoverCard load={loads[state]}>
      <HoverCardTrigger render={<Button variant="outline" size="sm" />}>
        {state === "ready" ? `${layout}, ${side}` : state}
      </HoverCardTrigger>
      <HoverCardContent side={side}>
        {layout === "cover" && <HoverCardMedia className="bg-primary" />}
        <HoverCardHeader
          avatar={
            <Avatar size="lg">
              <AvatarFallback>ML</AvatarFallback>
            </Avatar>
          }
          name="Mara Lindqvist"
          description="Product designer"
        />
        {layout === "header and facts" && (
          <HoverCardFacts
            items={[
              { label: "Team", value: "Onboarding" },
              { label: "Office", value: "Malmö" },
            ]}
          />
        )}
      </HoverCardContent>
    </HoverCard>
  );
}
