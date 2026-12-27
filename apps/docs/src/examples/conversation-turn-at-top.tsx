"use client";

import {
  Button,
  Conversation,
  ConversationContent,
  ConversationJump,
  Message,
  MessageContent,
  useInterval,
} from "glowyx-ui";
import { Fragment, useState } from "react";

const turns = [
  {
    question: "What should I see in Bergen in one day?",
    answer:
      "Begin at the harbour, before the ships arrive. The wooden houses of Bryggen are 300 years old and lean on each other.\n\nTake the funicular up Fløyen at ten. On top, walk away from the view for ten minutes: there is a lake, and nobody at it.\n\nHave fish soup at the market, but not at the first stall. In the afternoon the rain comes, so keep the museum for then.",
  },
  {
    question: "And if it doesn't rain?",
    answer:
      "Then take the boat to Askøy. It is the ordinary ferry, costs as much as a bus and goes under the bridge.",
  },
  {
    question: "Where do I sleep cheaply?",
    answer:
      "Three kinds of place are worth a look.\n\nHostels: the one on Montana hill has rooms for two, and the bus stops at the door. Ask for the side to the valley.\n\nRooms at people's homes: most are in Sandviken, twenty minutes on foot from the harbour along the water. They are quiet and often have a kitchen.\n\nCabins on the campsites: from May to September only. They have four beds and no sheets, so bring a sleeping bag. For three people they are the cheapest of all.\n\nWhatever you take, book it before the last week of May. The festival begins then, and the town is full.",
  },
  {
    question: "What do I bring home?",
    answer: "Brown cheese. It keeps for weeks, and nobody believes the taste until they try it.",
  },
];

export default function ConversationTurnAtTop() {
  const [asked, setAsked] = useState(1);
  const words = turns[asked - 1]?.answer.split(" ") ?? [];
  // How much of the last answer is there.
  const [written, setWritten] = useState(words.length);
  const isWriting = written < words.length;
  useInterval(() => setWritten((count) => count + 1), isWriting ? 50 : null);
  const next = turns[asked]?.question;

  return (
    <div className="flex h-[30rem] w-full max-w-2xl flex-col rounded-xl border border-border">
      <Conversation follow="turn" status={isWriting ? "streaming" : "idle"} className="flex-1">
        <ConversationContent>
          {turns.slice(0, asked).map(({ question, answer }, i) => {
            const isLast = i === asked - 1;
            return (
              <Fragment key={question}>
                <Message from="user">
                  <MessageContent>{question}</MessageContent>
                </Message>
                <Message from="assistant" status={isLast && isWriting ? "running" : "done"}>
                  <MessageContent>
                    {isLast ? words.slice(0, written).join(" ") : answer}
                  </MessageContent>
                </Message>
              </Fragment>
            );
          })}
        </ConversationContent>
        <ConversationJump />
      </Conversation>
      <div className="flex justify-center border-border border-t p-3">
        <Button
          variant="outline"
          disabled={isWriting}
          focusableWhenDisabled
          className="h-auto min-h-10 whitespace-normal py-2"
          onClick={() => {
            setAsked(next ? asked + 1 : 1);
            setWritten(next ? 0 : Number.POSITIVE_INFINITY);
          }}
        >
          {next ?? "Start again"}
        </Button>
      </div>
    </div>
  );
}
