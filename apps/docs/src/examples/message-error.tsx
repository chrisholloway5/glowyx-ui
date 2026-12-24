"use client";

import { Button, Message, MessageContent, MessageFooter } from "glowyx-ui";
import { useState } from "react";

const start = "To take the wheel off, turn the bike upside down and open the brake first. Then";
const rest =
  " loosen the lever on the axle, hold the wheel with one hand, and lift it out towards you.";

export default function MessageError() {
  const [failed, setFailed] = useState(true);
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>How do I take off the front wheel?</MessageContent>
      </Message>
      <Message
        from="assistant"
        status={failed ? "error" : "done"}
        statusLabels={{ error: "The answer broke off. The connection was lost." }}
      >
        <MessageContent>{failed ? start : start + rest}</MessageContent>
        <MessageFooter>
          {failed ? (
            <Button size="sm" variant="outline" onClick={() => setFailed(false)}>
              Go on
            </Button>
          ) : null}
        </MessageFooter>
      </Message>
    </div>
  );
}
