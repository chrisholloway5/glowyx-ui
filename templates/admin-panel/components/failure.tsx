"use client";

import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { Lock, ServerOff } from "lucide-react";
import { people } from "@/lib/pretend";
import { NotAllowed } from "@/lib/rights";
import type { Answer } from "@/lib/use-answer";

/** What stands in place of something that the server refused or didn't answer. */
export function Failure({
  of,
  size = "md",
}: {
  of: Pick<Answer<unknown>, "error" | "refetch" | "refetching">;
  size?: "sm" | "md";
}) {
  if (of.error instanceof NotAllowed) return <NotOpen size={size} />;
  return (
    <EmptyState size={size} live>
      <EmptyStateMedia>
        <ServerOff />
      </EmptyStateMedia>
      <EmptyStateTitle>That didn’t load</EmptyStateTitle>
      <EmptyStateDescription>
        {of.error instanceof Error ? of.error.message : "Something went wrong."}
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button variant="outline" size="sm" onClick={of.refetch}>
          Try again
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}

/** For a page or a part of it that whoever is signed in may not see. */
export function NotOpen({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <EmptyState size={size}>
      <EmptyStateMedia>
        <Lock />
      </EmptyStateMedia>
      <EmptyStateTitle>This isn’t open to you</EmptyStateTitle>
      <EmptyStateDescription>
        {people.owner.name} decides who sees what. Ask there if you need it for your work.
      </EmptyStateDescription>
    </EmptyState>
  );
}
