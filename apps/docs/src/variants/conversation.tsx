"use client";

import { Conversation, ConversationContent, Message, MessageContent } from "glowyx-ui";
import { type CSSProperties, useEffect, useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type conversation from "../content/items/conversation.ts";

const messages = [
  { from: "user", text: "Is it far to the lighthouse?" },
  { from: "assistant", text: "Forty minutes on foot, along the cliffs. The bus takes ten." },
  { from: "user", text: "Can I go up?" },
  { from: "assistant", text: "On Sundays, until five. There are 186 steps." },
  { from: "user", text: "Is there a café?" },
  { from: "assistant", text: "Yes, at its foot." },
] as const;

// Much less than the real width, so that the three show in a small picture.
const small = { "--glowyx-conversation-width": "11rem" } as CSSProperties;

export default function ConversationVariant({ follow, width }: CombinationOf<typeof conversation>) {
  // The last question is asked once the others are there, or nothing would move to the top.
  const [count, setCount] = useState(messages.length - 2);
  useEffect(() => setCount(messages.length), []);
  return (
    <Conversation
      follow={follow}
      className="h-56 w-72 max-w-full rounded-lg border border-border"
      style={small}
    >
      <ConversationContent width={width}>
        {messages.slice(0, count).map(({ from, text }) => (
          <Message key={text} from={from} size="sm">
            <MessageContent>{text}</MessageContent>
          </Message>
        ))}
      </ConversationContent>
    </Conversation>
  );
}
