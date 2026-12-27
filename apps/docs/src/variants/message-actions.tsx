"use client";

import {
  MessageAction,
  MessageActionCopy,
  MessageActionRating,
  MessageActionRetry,
  MessageActions,
} from "glowyx-ui";
import { ShareIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type messageActions from "../content/items/message-actions.ts";

export default function MessageActionsVariant({
  size,
  variant,
  state,
}: CombinationOf<typeof messageActions>) {
  return (
    <MessageActions size={size} variant={variant} disabled={state === "disabled"}>
      <MessageActionCopy text="Two eggs." />
      <MessageActionRetry loading={state === "loading"} />
      <MessageActionRating defaultValue={state === "pressed" ? "up" : null} />
      <MessageAction label="Share" icon={<ShareIcon aria-hidden="true" />} />
    </MessageActions>
  );
}
