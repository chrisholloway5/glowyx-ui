"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeTitle,
  PromptInput,
  PromptInputTextarea,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chatNotice from "../content/items/chat-notice.ts";

const actions = {
  error: "Try again",
  stopped: "Continue",
  offline: "Try now",
  limit: "See plans",
  declined: "Ask something else",
  "cut-off": "Continue",
  info: "More about it",
};

export default function ChatNoticeVariant({ kind, variant }: CombinationOf<typeof chatNotice>) {
  return (
    <div className="w-80 max-w-full">
      {/* Open, since the one for a lost connection comes by itself only then. */}
      <ChatNotice kind={kind} variant={variant} open>
        <ChatNoticeTitle />
        <ChatNoticeActions>
          <Button size="sm" variant={variant === "card" ? "outline" : "ghost"}>
            {actions[kind]}
          </Button>
        </ChatNoticeActions>
      </ChatNotice>
      {variant === "bar" && (
        <PromptInput>
          <PromptInputTextarea placeholder="Ask anything" />
        </PromptInput>
      )}
    </div>
  );
}
