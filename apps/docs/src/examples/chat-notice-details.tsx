"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  ChatNoticeTitle,
} from "glowyx-ui";
import { useState } from "react";

const fromTheServer = `POST /api/chat
503 Service Unavailable
retry-after: 12
{"error":{"type":"overloaded","message":"No capacity left in eu-west"},"request":"req_7Hq2mD"}`;

export default function ChatNoticeDetails() {
  const [attempt, setAttempt] = useState(1);
  const [until, setUntil] = useState(() => Date.now() + 12_000);

  return (
    <ChatNotice
      kind="error"
      variant="card"
      attempt={attempt}
      details={fromTheServer}
      className="w-full max-w-md"
    >
      <ChatNoticeTitle>No answer came</ChatNoticeTitle>
      <ChatNoticeDescription>
        Too many people are asking at the moment. Your question is saved.
      </ChatNoticeDescription>
      <ChatNoticeActions>
        <ChatNoticeCountdown
          until={until}
          render={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAttempt(attempt + 1);
                setUntil(Date.now() + 12_000);
              }}
            />
          }
        >
          Try again
        </ChatNoticeCountdown>
      </ChatNoticeActions>
    </ChatNotice>
  );
}
