"use client";

import { Button, Message, MessageContent, ThinkingIndicator } from "glowyx-ui";
import { useState } from "react";

export default function ThinkingIndicatorBasic() {
  const [isThinking, setIsThinking] = useState(true);
  return (
    <div className="flex w-full max-w-md flex-col">
      <Message from="user">
        <MessageContent>When does the last ferry go back?</MessageContent>
      </Message>
      <Message from="assistant">
        {isThinking ? (
          <ThinkingIndicator />
        ) : (
          <MessageContent>At 21:40, from the east pier.</MessageContent>
        )}
      </Message>
      <Button
        variant="outline"
        size="sm"
        className="mt-4 self-center"
        onClick={() => setIsThinking(!isThinking)}
      >
        {isThinking ? "Let the answer come" : "Ask again"}
      </Button>
    </div>
  );
}
