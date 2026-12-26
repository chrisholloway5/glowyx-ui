"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  ChatNoticeTitle,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useState } from "react";

const WAIT = 24_000;

export default function ChatNoticeLimit() {
  // Your server says when it ends.
  const [until, setUntil] = useState<number | null>(() => Date.now() + WAIT);

  return (
    <div className="w-full max-w-xl">
      {until !== null && (
        <ChatNotice kind="limit" variant="bar">
          <ChatNoticeTitle>You have sent all your messages</ChatNoticeTitle>
          <ChatNoticeDescription>
            <ChatNoticeCountdown until={until} onEnd={() => setUntil(null)} />
          </ChatNoticeDescription>
          <ChatNoticeActions>
            <Button size="sm" variant="ghost" nativeButton={false} render={<a href="#plans" />}>
              See plans
            </Button>
          </ChatNoticeActions>
        </ChatNotice>
      )}
      <PromptInput onSubmit={() => setUntil(Date.now() + WAIT)}>
        <PromptInputTextarea placeholder="One message every 24 seconds" />
        <PromptInputToolbar>
          <PromptInputSubmit disabled={until !== null} />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
