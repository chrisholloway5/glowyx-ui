"use client";

import {
  Button,
  Input,
  Label,
  MessageStateIcon,
  type MessageStateIconProps,
  Switch,
} from "glowyx-ui";
import { useEffect, useState } from "react";

type State = NonNullable<MessageStateIconProps["state"]>;

const words: Record<State, string> = {
  sending: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Not sent",
};
/** What the server reports next. A message that was read, or that failed, stays as it is. */
const next: Partial<Record<State, State>> = {
  sending: "sent",
  sent: "delivered",
  delivered: "read",
};

export default function MessageStateIconSending() {
  const [offline, setOffline] = useState(false);
  const [text, setText] = useState("On my way");
  const [messages, setMessages] = useState<{ id: number; text: string; state: State }[]>([
    { id: 0, text: "Where are you?", state: "read" },
  ]);
  const waiting = messages.some(({ state }) => next[state]);

  // Stands for the server, which reports a step from time to time.
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setMessages(
        messages.map((message) => {
          const state = message.state === "sending" && offline ? "failed" : next[message.state];
          return state ? { ...message, state } : message;
        }),
      );
    }, 1200);
    return () => clearTimeout(timer);
  }, [waiting, messages, offline]);

  const last = messages.at(-1);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground text-sm">
      <ul className="flex flex-col gap-2">
        {messages.slice(-4).map(({ id, text, state }) => (
          <li key={id} className="flex items-center justify-between gap-3">
            <span className="min-w-0 break-words">{text}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
              {words[state]}
              <MessageStateIcon state={state} className="data-[state=failed]:text-destructive" />
            </span>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          setMessages([...messages, { id: messages.length, text, state: "sending" }]);
          setText("");
        }}
      >
        <Input
          aria-label="Message"
          className="min-w-0 flex-1"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit">Send</Button>
      </form>
      <Label>
        <Switch checked={offline} onCheckedChange={setOffline} />
        No connection
      </Label>
      <p role="status" className="sr-only">
        {last?.state === "failed" ? `${last.text}: ${words.failed}` : ""}
      </p>
    </div>
  );
}
