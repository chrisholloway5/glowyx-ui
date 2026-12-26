"use client";

import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { MapPinOff } from "lucide-react";
import { pages } from "@/content/site";
import { LinkButton } from "./link-button";

export function WrongAddress() {
  return (
    <EmptyState size="lg">
      <EmptyStateMedia>
        <MapPinOff />
      </EmptyStateMedia>
      <EmptyStateTitle render={<h1>There is nothing at this address</h1>} />
      <EmptyStateDescription>
        It may have a slip in it. The search finds every order, customer and product by a part of
        its name.
      </EmptyStateDescription>
      <EmptyStateActions>
        <LinkButton href={pages.start.href}>Start</LinkButton>
        <LinkButton variant="outline" href={pages.orders.href}>
          Orders
        </LinkButton>
      </EmptyStateActions>
    </EmptyState>
  );
}
