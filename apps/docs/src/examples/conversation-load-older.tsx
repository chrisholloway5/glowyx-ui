"use client";

import {
  Conversation,
  ConversationContent,
  ConversationHistory,
  ConversationJump,
  Message,
  MessageContent,
} from "glowyx-ui";
import { useState } from "react";

const turns = [
  [
    "Can you plan six dinners for this week?",
    "Yes. How many are you, and is there anything you don't eat?",
  ],
  ["Four. No fish.", "Noted. Do you want leftovers for lunch, or just enough for the evening?"],
  [
    "Leftovers twice, please.",
    "Then I plan a big stew for Monday and a tray of vegetables for Thursday. Both are better on the second day.",
  ],
  [
    "What about Tuesday? We only have half an hour.",
    "Pasta with broccoli and almonds. While the water boils you cut the broccoli, and both cook in the same pot.",
  ],
  [
    "Something for the children on Wednesday?",
    "Pancakes. Savoury ones first, with cheese and spinach, then the rest of the dough with apples.",
  ],
  [
    "Friday we have guests.",
    "Risotto with peas looks after itself for longer than people think. Make the broth on Thursday, when the oven is on anyway.",
  ],
  [
    "How much rice is that for six?",
    "450 grams, and a litre and a half of broth. For a first course 60 grams each are enough.",
  ],
  [
    "And a dessert that I can make before?",
    "Chocolate mousse on Thursday evening. It needs four eggs, 200 grams of dark chocolate and a night in the fridge.",
  ],
  [
    "Can you make the shopping list?",
    "Here it is by shelf: vegetables, then dairy, then dry goods. I left out what you have at home: flour, oil, rice and salt.",
  ],
] as const;

const messages = turns.flatMap(([question, answer], i) => [
  { id: `dinner-${i}-q`, from: "user" as const, text: question },
  { id: `dinner-${i}-a`, from: "assistant" as const, text: answer },
]);

export default function ConversationLoadOlder() {
  const [from, setFrom] = useState(messages.length - 6);
  return (
    <Conversation className="h-96 w-full max-w-2xl rounded-xl border border-border">
      <ConversationContent>
        <ConversationHistory
          hasMore={from > 0}
          onLoadMore={async () => {
            // Stands for your request.
            await new Promise((done) => setTimeout(done, 900));
            setFrom((from) => Math.max(0, from - 4));
          }}
        />
        {messages.slice(from).map(({ id, from, text }) => (
          <Message key={id} messageId={id} from={from}>
            <MessageContent>{text}</MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationJump />
    </Conversation>
  );
}
