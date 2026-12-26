"use client";

import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  InlineMessage,
  Skeleton,
} from "glowyx-ui";
import { UnplugIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Answered } from "@/lib/answers";
import { useSession } from "./session";

interface PanelsProps<Data> {
  answer: Answered<Data> & { again: () => void };
  children: (data: Data) => ReactNode;
}

/** The panels of a page as soon as their answer is there. What stood there before stays when a later one fails. */
export function Panels<Data>({ answer: { data, problem, again }, children }: PanelsProps<Data>) {
  const session = useSession();
  // Without a name on the plate the fault lies there, and one button has to ask for both.
  const isLost = problem ?? (data === undefined ? session.problem : undefined);
  const retry = () => {
    if (session.problem) session.again();
    again();
  };
  if (data !== undefined) {
    return (
      <>
        {isLost && (
          <InlineMessage tone="warning" role="status">
            The server didn’t answer just now, so this may be a little old.{" "}
            <Button variant="link" size="sm" className="h-auto px-0" onClick={retry}>
              Look again
            </Button>
          </InlineMessage>
        )}
        {children(data)}
      </>
    );
  }
  if (isLost) {
    return (
      <EmptyState live>
        <EmptyStateMedia>
          <UnplugIcon />
        </EmptyStateMedia>
        <EmptyStateTitle>That didn’t load</EmptyStateTitle>
        <EmptyStateDescription>{isLost}</EmptyStateDescription>
        <EmptyStateActions>
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        </EmptyStateActions>
      </EmptyState>
    );
  }
  return (
    <>
      <p className="hidden noscript:block">
        This page needs JavaScript. Switch it on and load the page again.
      </p>
      <div role="status" className="flex flex-col gap-6 noscript:hidden">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </>
  );
}
