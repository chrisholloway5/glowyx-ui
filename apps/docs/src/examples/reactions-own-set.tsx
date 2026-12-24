"use client";

import { Reactions } from "glowyx-ui";

const choices = [
  { id: "yes", symbol: "✅", name: "Agreed" },
  { id: "no", symbol: "⛔", name: "Not like this" },
  { id: "question", symbol: "❓", name: "I have a question" },
  { id: "rocket", symbol: "🚀", name: "Ship it" },
];

export default function ReactionsOwnSet() {
  return (
    <Reactions
      label="Reactions to the proposal"
      choices={choices}
      items={[
        { id: "yes", count: 7 },
        { id: "question", count: 2, mine: true },
      ]}
      onToggle={() => {}}
    />
  );
}
