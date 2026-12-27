"use client";

import {
  Conversation,
  ConversationContent,
  ConversationJump,
  Message,
  MessageContent,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  useInterval,
} from "glowyx-ui";
import { Fragment, useState } from "react";

const words =
  "Start with the walls, since everything else has to match them. North light is cool and makes grey look blue, so in a room like yours a warm white does more than a bright one.\n\nPaint a square of one metre on two walls, and look at it in the morning, at noon and with the lamp on. A small card from the shop tells you nothing: the colour always looks stronger on a whole wall.\n\nThen the wood. You have an oak floor, so leave the shelves lighter or much darker than it. What is nearly the same looks like a mistake.\n\nLast the textiles. Three colours are enough, one of them in the curtains and in one other place. If you are unsure, take the curtains in the colour of the wall and let the rug speak.".split(
    " ",
  );

export default function ConversationStreaming() {
  const [questions, setQuestions] = useState(["How do I choose colours for a north-facing room?"]);
  // How much of the last answer is there.
  const [written, setWritten] = useState(words.length);
  const [stopped, setStopped] = useState<Record<number, number>>({});
  const last = questions.length - 1;
  const isWriting = written < words.length && stopped[last] === undefined;
  useInterval(() => setWritten((count) => count + 2), isWriting ? 70 : null);

  return (
    <div className="flex h-[30rem] w-full max-w-2xl flex-col rounded-xl border border-border">
      <Conversation
        status={isWriting ? (written === 0 ? "submitted" : "streaming") : "idle"}
        className="flex-1"
      >
        <ConversationContent>
          {questions.map((question, i) => {
            const end = stopped[i] ?? (i === last ? written : words.length);
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: questions are only ever added at the end
              <Fragment key={i}>
                <Message from="user">
                  <MessageContent>{question}</MessageContent>
                </Message>
                <Message
                  from="assistant"
                  status={
                    stopped[i] !== undefined ? "stopped" : end < words.length ? "running" : "done"
                  }
                >
                  <MessageContent>{words.slice(0, end).join(" ")}</MessageContent>
                </Message>
              </Fragment>
            );
          })}
        </ConversationContent>
        <ConversationJump />
      </Conversation>
      <div className="px-3 pb-3">
        <PromptInput
          status={isWriting ? "streaming" : "idle"}
          onStop={() => setStopped({ ...stopped, [last]: written })}
          onSubmit={({ text }) => {
            setQuestions([...questions, text]);
            setWritten(0);
          }}
        >
          <PromptInputTextarea placeholder="Ask something, then scroll up while it answers" />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </div>
  );
}
