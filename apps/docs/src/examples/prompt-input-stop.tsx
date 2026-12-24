"use client";

import {
  type ChatStatus,
  Message,
  MessageContent,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  useInterval,
} from "glowyx-ui";
import { useState } from "react";

const answer =
  "Soak the beans overnight. The next day, cook them slowly with an onion and two bay leaves for about an hour and a half. Salt them only at the end, or the skins stay tough.".split(
    " ",
  );

export default function PromptInputStop() {
  const [question, setQuestion] = useState("How do I cook dried beans?");
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [words, setWords] = useState(answer.length);

  // Stands for the answer of your server, which comes in pieces.
  useInterval(
    () => {
      setStatus(words + 1 < answer.length ? "streaming" : "idle");
      setWords(words + 1);
    },
    status === "idle" ? null : status === "submitted" ? 1200 : 120,
  );

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <div className="min-h-44">
        <Message from="user">
          <MessageContent>{question}</MessageContent>
        </Message>
        <Message
          from="assistant"
          status={status !== "idle" ? "running" : words < answer.length ? "stopped" : "done"}
        >
          <MessageContent>{answer.slice(0, words).join(" ")}</MessageContent>
        </Message>
      </div>
      <PromptInput
        status={status}
        onStop={() => setStatus("idle")}
        onSubmit={({ text }) => {
          setQuestion(text);
          setWords(0);
          setStatus("submitted");
        }}
      >
        <PromptInputTextarea placeholder="Ask something else" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
