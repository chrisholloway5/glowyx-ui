"use client";

import { ThinkingIndicator } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type thinkingIndicator from "../content/items/thinking-indicator.ts";

export default function ThinkingIndicatorVariant({
  variant,
  size,
  detail,
  onStop,
}: CombinationOf<typeof thinkingIndicator>) {
  return (
    <ThinkingIndicator
      variant={variant}
      size={size}
      delay={0}
      label="Reading 3 pages"
      detail={detail && "guide/storm-damage.md"}
      onStop={onStop ? () => {} : undefined}
    />
  );
}
