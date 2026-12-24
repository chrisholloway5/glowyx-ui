"use client";

import { ConversationMarker, ConversationMarkerAction } from "glowyx-ui";
import { useState } from "react";

export default function ConversationMarkerSummary() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col gap-4 text-sm">
      <ConversationMarker kind="summary">
        24 earlier messages were summarised
        <ConversationMarkerAction
          aria-label={open ? "Hide the summary" : "Show the summary"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide" : "Show"}
        </ConversationMarkerAction>
      </ConversationMarker>
      {open && (
        <p className="rounded-lg bg-muted px-3 py-2">
          You are planning a week in Porto in May for four people. The flights are booked. You want
          a flat near the river, with two bedrooms, for less than €900.
        </p>
      )}
      <p className="max-w-[85%] self-end rounded-lg bg-muted px-3 py-2">
        Which of the three flats has a balcony?
      </p>
      <p>The second one, on Rua das Flores. It looks onto the courtyard, not the street.</p>
    </div>
  );
}
