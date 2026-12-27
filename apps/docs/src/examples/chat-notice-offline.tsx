"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeDescription,
  ChatNoticeTitle,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useState } from "react";

export default function ChatNoticeOffline() {
  // Leave out `connection` in your app: the browser says when the connection is gone.
  const [isOnline, setIsOnline] = useState(true);

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => setIsOnline(!isOnline)}
      >
        {isOnline ? "Cut the connection" : "Connect again"}
      </Button>
      <div>
        <ChatNotice
          kind="offline"
          variant="bar"
          connection={{ status: isOnline ? "online" : "offline" }}
        >
          <ChatNoticeTitle />
          <ChatNoticeDescription>What you send goes out later.</ChatNoticeDescription>
        </ChatNotice>
        <PromptInput onSubmit={() => {}}>
          <PromptInputTextarea placeholder="Ask anything" />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </div>
  );
}
