"use client";

import { Button, Input, useStickToBottom, useTimeout } from "glowyx-ui";
import { type FormEvent, useState } from "react";

const replies = [
  "The blue one is in stock again. Shall I put one aside for you?",
  "We're open until eight today, and from ten to four on Saturday.",
  "Yes, bring it back within 30 days, with or without the box.",
];

const first = [
  { mine: true, text: "Hello, do you still have the Harbour lamp?" },
  { mine: false, text: "Hi! In white and in green. The blue one comes in next week." },
  { mine: true, text: "Is the green one dark or more like mint?" },
  {
    mine: false,
    text: "Dark, like a wine bottle. The shade is glass, so it lets some light through.",
  },
  { mine: true, text: "Nice. Does it take ordinary bulbs?" },
  { mine: false, text: "Yes, any E27 bulb up to 40 watts. One comes with it." },
];

export default function UseStickToBottomChat() {
  const [messages, setMessages] = useState(first);
  const { viewportRef, contentRef, scrollToEnd } = useStickToBottom();
  const say = (mine: boolean, text: string) => setMessages((now) => [...now, { mine, text }]);

  // An answer keeps the end in view only for a reader who is there.
  const answer = useTimeout(() => say(false, replies[messages.length % 3] ?? ""), null);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("message")).trim();
    if (!text) return;
    event.currentTarget.reset();
    say(true, text);
    // Whoever writes wants to see it, wherever they were reading.
    scrollToEnd();
    answer.start(1200);
  }

  return (
    <div className="flex w-full max-w-sm flex-col overflow-hidden rounded-xl border border-border bg-card">
      <section
        ref={viewportRef}
        aria-label="Messages"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls must be reachable
        tabIndex={0}
        className="h-72 overflow-y-auto focus-visible:outline-hidden focus-visible:inset-ring-[3px] focus-visible:inset-ring-ring"
      >
        <ol ref={contentRef} className="flex flex-col gap-2 p-4 text-sm">
          {messages.map(({ mine, text }, index) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: messages are only ever added at the end
              key={index}
              data-mine={mine || undefined}
              className="wrap-anywhere max-w-[85%] self-start rounded-lg bg-muted px-3 py-2 data-mine:self-end data-mine:bg-primary data-mine:text-primary-foreground"
            >
              <span className="sr-only">{mine ? "You: " : "Shop: "}</span>
              {text}
            </li>
          ))}
        </ol>
      </section>
      <form onSubmit={send} className="flex gap-2 border-border border-t p-3">
        <Input
          name="message"
          aria-label="Message"
          placeholder="Write a message"
          autoComplete="off"
        />
        <Button type="submit">Send</Button>
      </form>
    </div>
  );
}
