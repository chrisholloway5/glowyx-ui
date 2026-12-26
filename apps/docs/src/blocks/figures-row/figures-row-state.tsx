"use client";

import { cn } from "cn";
import {
  Button,
  LoadState,
  LoadStateError,
  LoadStateLoading,
  type LoadStateProps,
  useAnnounce,
} from "glowyx-ui";
import { CircleAlertIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

export interface TileProps extends Pick<LoadStateProps, "status" | "onRetry"> {
  name: string;
  words: { failed: string; failedOf: string; retry: string; retryOf: string };
  /** What stands there while it loads. */
  skeleton: ReactNode;
  /** The name as it stands above the figure. */
  heading: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * What is in the tile lies on the rows of the list, so that the figures of a row share a line. On a phone
 * the name and the change stand at the start, and the figure at the end.
 */
const onRows = [
  "[&>div]:grid [&>div]:grid-cols-[minmax(45%,1fr)_minmax(0,auto)] [&>div]:items-center [&>div]:gap-x-4",
  "@xl/figures:grid @xl/figures:grid-cols-1 @xl/figures:grid-rows-subgrid @xl/figures:row-span-full",
  "@xl/figures:[&>div]:grid-cols-1 @xl/figures:[&>div]:grid-rows-subgrid @xl/figures:[&>div]:row-span-full @xl/figures:[&>div]:items-start @xl/figures:[&>div]:gap-x-0",
];

/** One figure: on its way, there, or failed in its own place while the others stand. */
export function Tile({
  name,
  words,
  skeleton,
  heading,
  status,
  onRetry,
  className,
  children,
}: TileProps) {
  return (
    <LoadState
      status={status}
      label={name}
      // Of all that came at once the section speaks, and not each of them.
      labels={{ loaded: () => "", error: () => words.failedOf }}
      onRetry={onRetry}
      // Figures stand while they are loaded again. One that failed then is no longer there: an old one
      // among new ones would be taken for new.
      keepContent={status !== "error"}
      className={cn(onRows, className)}
    >
      <LoadStateLoading>{skeleton}</LoadStateLoading>
      <LoadStateError>
        {({ retry, retrying }) => (
          <>
            {heading}
            <p className="col-start-1 flex min-w-0 items-start gap-1.5 text-muted-foreground text-sm @xl/figures:mt-1">
              <CircleAlertIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-destructive"
              />
              <span className="min-w-0">{words.failed}</span>
            </p>
            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                aria-label={words.retryOf}
                loading={retrying}
                onClick={retry}
                className="col-start-2 row-span-2 row-start-1 h-auto min-h-8 max-w-full whitespace-normal wrap-anywhere justify-self-end self-center py-1 @xl/figures:self-start @xl/figures:col-start-1 @xl/figures:row-span-2 @xl/figures:row-start-3 @xl/figures:mt-2 @xl/figures:justify-self-start"
              >
                {words.retry}
              </Button>
            )}
          </>
        )}
      </LoadStateError>
      {children}
    </LoadState>
  );
}

/** Says once that the figures are there, however many of them were on their way. */
export function SayLoaded({ loading, words }: { loading: boolean; words: string }) {
  const { announce, region } = useAnnounce();
  const before = useRef(loading);
  useEffect(() => {
    if (before.current && !loading) announce(words);
    before.current = loading;
  }, [loading, words, announce]);
  return region;
}
