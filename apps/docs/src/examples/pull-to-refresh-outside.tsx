"use client";

import { Button, PullToRefresh } from "glowyx-ui";
import { useState } from "react";

const messages = [
  "Ida: Are we still on for lunch?",
  "Tom: The parcel is at the neighbours'.",
  "Mum: Call me when you have a minute.",
];

export default function PullToRefreshOutside() {
  const [refreshing, setRefreshing] = useState(false);

  async function fetchMessages() {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setRefreshing(false);
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <PullToRefresh onRefresh={fetchMessages} refreshing={refreshing}>
        <ul className="divide-y divide-border">
          {messages.map((text) => (
            <li key={text} className="py-3 text-sm">
              {text}
            </li>
          ))}
        </ul>
      </PullToRefresh>
      {/* In an app this is the tab one is on already, pressed again. */}
      <Button
        className="self-start"
        variant="secondary"
        onClick={fetchMessages}
        disabled={refreshing}
        focusableWhenDisabled
      >
        Messages
      </Button>
    </div>
  );
}
