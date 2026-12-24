"use client";

import { Button } from "../ui/button.js";

export interface MarkActionProps {
  /** Its data-slot: "treemap-action". */
  slot: string;
  /** The mark one is on, or was on last, and a hint before there is one. */
  text: string;
  /** The button's name with the mark's in it: "Open Europe". Without one there is no button, at the same height. */
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  disabled?: boolean | undefined;
}

/**
 * A line under a chart that names the mark and offers what a press on it does, as a real button: a chart's cursor is a
 * slider, and a screen reader on a touch screen can move one but not press Enter on it.
 *
 * Give it the mark one was on last, not the one that shows: a press on the button is one outside of the plot, which
 * takes a tapped tooltip away before the click comes.
 */
export function MarkAction({ slot, text, actionLabel, onAction, disabled }: MarkActionProps) {
  return (
    <div
      data-slot={slot}
      className="flex min-h-8 min-w-0 shrink-0 items-center justify-between gap-3 text-muted-foreground text-sm print:hidden"
    >
      {/* The button says it, and the cursor has said it. */}
      <span
        data-slot={`${slot}-text`}
        aria-hidden={actionLabel ? "true" : undefined}
        className="wrap-anywhere min-w-0"
      >
        {text}
      </span>
      {actionLabel ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={onAction}
          className="h-auto min-h-8 max-w-[60%] shrink-0 whitespace-normal wrap-anywhere"
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
