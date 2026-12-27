"use client";

import { ContactLog } from "glowyx-ui";

const kinds = [
  {
    id: "call",
    label: "Call",
    outcomes: [
      { id: "reached", label: "Reached" },
      { id: "no-answer", label: "No answer" },
      { id: "left-message", label: "Left a message" },
    ],
  },
  { id: "visit", label: "Visit" },
];

export default function ContactLogCall() {
  return (
    <ContactLog
      className="w-full max-w-md"
      size="sm"
      kinds={kinds}
      people={[{ id: "mo", name: "Mo Hart" }]}
      defaultValue={{ kind: "call", people: ["mo"], outcome: "reached", note: "Wants a sample." }}
      locale="en-US"
      onSave={() => {}}
    />
  );
}
