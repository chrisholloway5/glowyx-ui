"use client";

import {
  ConversationList,
  ConversationListGroup,
  ConversationListItem,
  ConversationListSearch,
} from "glowyx-ui";
import { useState } from "react";

const chats = [
  { id: "soup", title: "Soup for twelve people" },
  { id: "sourdough", title: "Sourdough in a cold kitchen" },
  { id: "knives", title: "How to sharpen kitchen knives" },
  { id: "tides", title: "Tides at the harbour in June" },
  { id: "kayak", title: "Packing list for the kayak trip" },
];

export default function ConversationListWithSearch() {
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Or ask your server, which can look into the messages too.
  const found = chats.filter(({ title }) =>
    title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <ConversationList value={open} onValueChange={setOpen} className="min-h-72 max-w-72">
      <ConversationListSearch value={query} onValueChange={setQuery} />
      <ConversationListGroup label={query.trim() ? "Found" : "Recent"}>
        {found.map(({ id, title }) => (
          <ConversationListItem key={id} value={id} title={title} href={`#${id}`} />
        ))}
      </ConversationListGroup>
    </ConversationList>
  );
}
