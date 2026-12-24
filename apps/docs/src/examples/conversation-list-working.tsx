"use client";

import {
  ConversationList,
  ConversationListGroup,
  ConversationListItem,
  type RunStatus,
  useNow,
} from "glowyx-ui";
import { useState } from "react";

interface Chat {
  id: string;
  title: string;
  preview: string;
  minutes: number;
  status?: RunStatus;
  unread?: boolean;
}

const chats: Chat[] = [
  {
    id: "museum",
    title: "Opening hours of 40 museums",
    preview: "Reading the page of number 23",
    minutes: 0,
    status: "running",
  },
  {
    id: "invoices",
    title: "Sort the invoices of this year",
    preview: "May I move 12 files to Paid?",
    minutes: 4,
    status: "waiting",
  },
  {
    id: "report",
    title: "Report on the water samples",
    preview: "Here is the report, with a table for each lake.",
    minutes: 35,
    unread: true,
  },
  {
    id: "stock",
    title: "Compare this week's stock",
    preview: "The spreadsheet couldn't be opened.",
    minutes: 130,
    status: "error",
  },
  {
    id: "names",
    title: "Names for a sailing boat",
    preview: "Then I would take Kittiwake.",
    minutes: 60 * 26,
  },
];

export default function ConversationListWorking() {
  const [open, setOpen] = useState("names");
  // Your chats bring their own dates. These are so and so long ago whenever you read this.
  const now = useNow({ paused: true });
  return (
    <ConversationList
      density="comfortable"
      value={open}
      onValueChange={setOpen}
      className="max-w-80"
    >
      <ConversationListGroup label="Recent">
        {chats.map(({ id, minutes, ...chat }) => (
          <ConversationListItem
            key={id}
            value={id}
            href={`#${id}`}
            date={now === null ? null : now - minutes * 60_000}
            {...chat}
          />
        ))}
      </ConversationListGroup>
    </ConversationList>
  );
}
