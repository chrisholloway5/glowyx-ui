import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { Inbox } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type emptyState from "../content/items/empty-state.ts";

export default function EmptyStateVariant({
  size,
  variant,
  layout,
  media,
}: CombinationOf<typeof emptyState>) {
  return (
    <EmptyState size={size} variant={variant} layout={layout} className="w-72 max-w-full">
      {media !== "none" && (
        <EmptyStateMedia variant={media}>
          <Inbox className={media === "bare" ? "size-8" : undefined} />
        </EmptyStateMedia>
      )}
      <EmptyStateTitle>No messages</EmptyStateTitle>
      <EmptyStateDescription>New ones land here.</EmptyStateDescription>
      <EmptyStateActions>
        <Button size={size}>Write one</Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
