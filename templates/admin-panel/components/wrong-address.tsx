"use client";

import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { MapPinOff } from "lucide-react";
import { pages } from "@/content/site";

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
        <Button render={<a href={pages.start.href} />}>Start</Button>
        <Button variant="outline" render={<a href={pages.orders.href} />}>
          Orders
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
