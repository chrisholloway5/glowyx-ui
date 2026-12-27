import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  InlineMessage,
  Skeleton,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import type { labels as ourLabels } from "./record-page-data";
import type { Loaded } from "./record-page-load";

export interface PanelProps {
  title: string;
  headingLevel: 2 | 3 | 4;
  /** Stands at the end of the title's line. */
  action?: ReactNode;
  children: ReactNode;
}

/** A card with a title that names it. */
export function Panel({ title, headingLevel, action, children }: PanelProps) {
  const id = useId();
  const Heading = `h${headingLevel}` as "h2";
  return (
    <Card
      render={<section aria-labelledby={id} />}
      className="min-w-0 gap-3 py-4 [--glowyx-card-pad:--spacing(4)] print:break-inside-avoid print:shadow-none"
    >
      <CardHeader className="min-h-8 items-center">
        <CardTitle render={<Heading id={id} />} className="text-base">
          {title}
        </CardTitle>
        {action && (
          <CardAction className="row-span-1 flex items-center gap-2 self-center print:hidden">
            {action}
          </CardAction>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** What stands in place of a part that is on its way or could not be loaded, and over one that is out of date. */
export function PartState({
  part,
  labels,
  lines = 4,
}: {
  part: Loaded<unknown>;
  labels: typeof ourLabels;
  /** How many lines stand for it until it is there. */
  lines?: number;
}) {
  if (part.isLoading) {
    return part.value === undefined ? (
      <div role="status" className="flex flex-col gap-4 py-2">
        <span className="sr-only">{labels.loading}</span>
        {Array.from({ length: lines }, (_, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
          <Skeleton key={at} className="h-5 w-full odd:w-4/5" />
        ))}
      </div>
    ) : null;
  }
  if (!part.isFailed) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <InlineMessage tone="error" role="alert">
        {part.value === undefined ? labels.failed : labels.failedOver}
      </InlineMessage>
      <Button size="sm" variant="outline" onClick={part.reload}>
        {labels.retry}
      </Button>
    </div>
  );
}
