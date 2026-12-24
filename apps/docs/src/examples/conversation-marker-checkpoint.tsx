"use client";

import { Button, ConversationMarker, ConversationMarkerAction } from "glowyx-ui";
import { useState } from "react";

const all = [
  { ask: "Make the header smaller on phones.", at: "14:02" },
  { ask: "Use the green from the logo for the buttons.", at: "14:15" },
  { ask: "Put the prices in a table.", at: "14:32" },
  { ask: "Now make the table wider." },
];

export default function ConversationMarkerCheckpoint() {
  const [count, setCount] = useState(all.length);
  return (
    <div className="flex w-full max-w-md flex-col gap-4 text-sm">
      {all.slice(0, count).map(({ ask, at }, index) => (
        <div key={ask} className="flex flex-col gap-4">
          <p className="max-w-[85%] self-end rounded-lg bg-muted px-3 py-2">{ask}</p>
          {at && (
            <ConversationMarker kind="checkpoint">
              Saved at {at}
              {/* Your app would ask first: what came after it is lost. */}
              <ConversationMarkerAction
                aria-label={`Restore to ${at}`}
                onClick={() => setCount(index + 1)}
              >
                Restore
              </ConversationMarkerAction>
            </ConversationMarker>
          )}
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => setCount(all.length)}
      >
        Bring all of it back
      </Button>
    </div>
  );
}
