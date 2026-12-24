"use client";

import {
  ConversationList,
  ConversationListGroup,
  ConversationListItem,
  groupByDate,
} from "glowyx-ui";
import { useState } from "react";

const chats = [
  { id: "porto", title: "Three days in Porto", updated: "2026-12-24T09:12:00Z" },
  { id: "bread", title: "Why the bread doesn't rise", updated: "2026-12-24T07:40:00Z" },
  {
    id: "lease",
    title: "Questions about the lease before we sign it",
    updated: "2026-12-23T16:05:00Z",
  },
  { id: "speech", title: "Speech for Ada's birthday", updated: "2026-12-19T19:30:00Z" },
  { id: "bike", title: "Which bicycle for a tall rider", updated: "2026-12-02T11:00:00Z" },
  { id: "tax", title: "Tax return, first draft", updated: "2026-10-14T08:20:00Z" },
];

// The time stands still here. useConversationGroups(chats, { getDate }) does the same with a clock.
const groups = groupByDate(chats, {
  getDate: (chat) => chat.updated,
  now: "2026-12-24T10:00:00Z",
  timeZone: "UTC",
  locale: "en-US",
});

export default function ConversationListBasic() {
  const [open, setOpen] = useState("porto");
  return (
    <ConversationList value={open} onValueChange={setOpen} className="max-w-72">
      {groups.map((group) => (
        <ConversationListGroup key={group.key} label={group.label}>
          {group.items.map((chat) => (
            <ConversationListItem
              key={chat.id}
              value={chat.id}
              title={chat.title}
              href={`#${chat.id}`}
            />
          ))}
        </ConversationListGroup>
      ))}
    </ConversationList>
  );
}
