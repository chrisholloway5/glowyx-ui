"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeTitle,
  Message,
  MessageContent,
  useTimeout,
} from "glowyx-ui";
import { RotateCcwIcon } from "lucide-react";
import { useState } from "react";

const half =
  "Bread needs four things: flour, water, salt and time. Mix the first three and let the";
const rest =
  " dough rest overnight in the fridge. In the morning shape it, wait an hour, and bake it at 230 °C for forty minutes.";

export default function ChatNoticeError() {
  const [attempt, setAttempt] = useState(1);
  const [isTrying, setIsTrying] = useState(false);
  const isAnswered = attempt > 2;
  // Stands for your server: the second try fails, the third gets through.
  useTimeout(
    () => {
      setIsTrying(false);
      setAttempt(attempt + 1);
    },
    isTrying ? 1200 : null,
  );

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>How do I bake bread?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>{isAnswered ? half + rest : `${half} …`}</MessageContent>
        {!isAnswered && (
          <ChatNotice kind="error" attempt={attempt}>
            <ChatNoticeTitle />
            <ChatNoticeActions>
              <Button
                size="sm"
                variant="ghost"
                loading={isTrying}
                onClick={() => setIsTrying(true)}
              >
                <RotateCcwIcon aria-hidden="true" />
                Try again
              </Button>
            </ChatNoticeActions>
          </ChatNotice>
        )}
      </Message>
    </div>
  );
}
