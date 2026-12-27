"use client";

import {
  Button,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type { labels as ourLabels } from "./events-page-data";

export interface EventsPageSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** How many events the choice leaves. */
  count: number;
  /** Without it there is nothing to take back. */
  onClear: (() => void) | null;
  labels: typeof ourLabels;
  /** The filters. */
  children: ReactNode;
}

/** The filters where there is no room beside the list. It is fetched with the first press on its button. */
export function EventsPageSheet({
  open,
  onOpenChange,
  count,
  onClear,
  labels,
  children,
}: EventsPageSheetProps) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent closeLabel={labels.close}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{labels.filters}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>{children}</ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          {onClear && (
            <Button variant="outline" onClick={onClear}>
              {labels.clear}
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>{labels.show(count)}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
