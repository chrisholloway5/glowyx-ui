"use client";

import { PromptQuote } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type askSelection from "../content/items/ask-selection.ts";

export default function AskSelectionVariant({
  size,
  from,
  onJump,
  onRemove,
}: CombinationOf<typeof askSelection>) {
  return (
    <PromptQuote
      size={size}
      from={from && "Assistant"}
      text="Bicycles travel free of charge on weekdays, as long as there is room at the back of the boat, and on Sundays for 4 euros."
      onJump={onJump ? () => {} : undefined}
      onRemove={onRemove ? () => {} : undefined}
      className="max-w-72"
    />
  );
}
