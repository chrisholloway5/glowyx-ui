"use client";

import { addDays, ConversationMarker, useToday } from "glowyx-ui";

const days = [
  {
    ago: 9,
    messages: [
      "Mara: The oven comes next week. Is somebody there to let them in?",
      "Jonas: I am, from seven.",
      "Mara: Thank you. They need the back door.",
    ],
  },
  {
    ago: 1,
    messages: [
      "Jonas: The oven is in. It heats up in six minutes.",
      "Aisha: First bread tomorrow?",
      "Jonas: Two trays, to be safe.",
    ],
  },
  {
    ago: 0,
    messages: [
      "Aisha: Both trays are gone.",
      "Mara: Already? It isn't even nine.",
      "Aisha: I'm making four tomorrow.",
    ],
  },
];

export default function ConversationMarkerDays() {
  // These messages are as old as this page. Yours have a time of their own: date={message.sentAt}.
  const today = useToday();
  return (
    <section
      aria-label="Bakery"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls must be reachable
      tabIndex={0}
      className="h-72 w-full max-w-md overflow-y-auto rounded-xl border border-border px-4 pb-4 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {/* Each day in an element of its own: so the next one pushes the last one away. */}
      {days.map(({ ago, messages }) => (
        <div key={ago}>
          <ConversationMarker
            kind="day"
            variant="pill"
            sticky
            date={today && addDays(today, -ago)}
          />
          <ul className="flex flex-col gap-3 py-2">
            {messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
