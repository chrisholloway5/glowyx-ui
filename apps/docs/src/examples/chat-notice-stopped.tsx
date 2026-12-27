"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeTitle,
  Message,
  MessageContent,
  useInterval,
} from "glowyx-ui";
import { useState } from "react";

const words =
  "Take the early train on Friday, as it is the only one with a direct connection. You arrive at eleven, which leaves time for lunch before the hotel lets you in. On Saturday walk the old town first and keep the museum for the afternoon, when it rains most often. Sunday is for the coast: the bus leaves every hour from the station.".split(
    " ",
  );

export default function ChatNoticeStopped() {
  const [written, setWritten] = useState(24);
  const [isWriting, setIsWriting] = useState(false);
  const isComplete = written >= words.length;
  useInterval(() => setWritten(written + 1), isWriting && !isComplete ? 80 : null);

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>Plan a weekend in Porto for me</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>{words.slice(0, written).join(" ")}</MessageContent>
        {!isWriting && (
          <ChatNotice kind="stopped">
            <ChatNoticeTitle />
            <ChatNoticeActions>
              <Button size="sm" variant="ghost" onClick={() => setIsWriting(true)}>
                Continue
              </Button>
            </ChatNoticeActions>
          </ChatNotice>
        )}
        {isWriting && !isComplete && (
          <Button size="sm" variant="ghost" onClick={() => setIsWriting(false)}>
            Stop
          </Button>
        )}
      </Message>
    </div>
  );
}
