"use client";

import {
  AvatarFallback,
  Button,
  Conversation,
  ConversationContent,
  ConversationJump,
  initialsOf,
  Message,
  MessageAuthor,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  useConversation,
} from "glowyx-ui";
import { useState } from "react";

const people = ["Ines Duarte", "Tom Okafor", "Mei Lindqvist"];
const texts = [
  "The stage is up. We need one more pair of hands for the lights.",
  "I'm there at four. Is the long cable still in the van?",
  "It is, under the blankets.",
  "The caterer asks how many eat without meat.",
  "Eleven, and two without gluten.",
  "Thanks, passed on.",
  "Rain at eight, they say. Shall we put up the second tent?",
  "Yes, better now than in the dark.",
  "Bring the heavy pegs, the ground is soft by the river.",
  "Found them. Also found last year's sign.",
  "The band is stuck behind Santarém. They will be an hour late.",
  "Then we begin with the short film.",
  "The projector is with me. I need a table for it.",
  "There is one behind the bar.",
];

/** Counts what has come since the end was last in view. */
function NewMessages({ total }: { total: number }) {
  const { atEnd } = useConversation();
  const [seen, setSeen] = useState(total);
  if (atEnd && seen !== total) setSeen(total);
  return <ConversationJump count={total - seen} />;
}

export default function ConversationNewMessages() {
  const [total, setTotal] = useState(8);
  return (
    <div className="flex h-[28rem] w-full max-w-2xl flex-col rounded-xl border border-border">
      <Conversation label="Summer party" announce={false} className="flex-1">
        <ConversationContent>
          {texts.slice(0, total).map((text, i) => {
            const author = people[i % people.length] ?? "";
            return (
              <Message key={text} from="assistant" author={author}>
                <MessageAvatar>
                  <AvatarFallback>{initialsOf(author)}</AvatarFallback>
                </MessageAvatar>
                <MessageHeader>
                  <MessageAuthor />
                </MessageHeader>
                <MessageContent>{text}</MessageContent>
              </Message>
            );
          })}
        </ConversationContent>
        <NewMessages total={total} />
      </Conversation>
      <div className="flex flex-wrap items-center justify-between gap-2 border-border border-t p-3 text-sm">
        <p className="text-muted-foreground">Scroll up, then let a message come.</p>
        <Button
          size="sm"
          variant="outline"
          disabled={total === texts.length}
          focusableWhenDisabled
          onClick={() => setTotal(total + 1)}
        >
          Next message
        </Button>
      </div>
    </div>
  );
}
