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
import type { ComponentType, ReactNode } from "react";
import type { Answered } from "@/lib/answers";
import { usePart } from "@/lib/use-part";
import { silent } from "@/lib/words";
import { useSession } from "./session";

interface PanelsProps<Data> {
  answer: Answered<Data> & { again: () => void };
  /** What draws them, if it comes in a file of its own. */
  part?: { isHere: boolean; isLost: boolean; again: () => void };
  children: (data: Data) => ReactNode;
}

/** The panels of a page as soon as their answer is there. What stood there before stays when a later one fails. */
export function Panels<Data>({ answer, part, children }: PanelsProps<Data>) {
  const { data, problem, again } = answer;
  const session = useSession();
  // Without a name on the plate the fault lies there, and one button has to ask for both.
  // Who is there comes with another answer, and without it everything would look closed for a moment.
  const isReady = data !== undefined && session.me !== undefined && (!part || part.isHere);
  const isLost = problem ?? (isReady ? undefined : (session.problem ?? (part?.isLost && silent)));
  const retry = () => {
    if (session.problem) session.again();
    if (part?.isLost) part.again();
    again();
  };
  if (isReady) {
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

interface PanelsOfProps<Data> {
  answer: PanelsProps<Data>["answer"];
  /** Fetches what draws them. It stands outside of the component. */
  load: () => Promise<ComponentType<{ data: Data }>>;
}

/** The same for forms, which weigh more than the page round them: they come while the server is asked. */
export function PanelsOf<Data>({ answer, load }: PanelsOfProps<Data>) {
  const { part: Forms, isLost, again } = usePart(load);
  return (
    <Panels answer={answer} part={{ isHere: !!Forms, isLost, again }}>
      {(data) => Forms && <Forms data={data} />}
    </Panels>
  );
}
