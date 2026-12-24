"use client";

import {
  ConversationList,
  ConversationListActions,
  ConversationListGroup,
  ConversationListItem,
  ConversationListRename,
  groupByDate,
  MenuItem,
  MenuSeparator,
} from "glowyx-ui";
import { Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";

const saved = [
  { id: "plan", title: "Garden plan for spring", updated: "2026-11-30T10:00:00Z", pinned: true },
  { id: "choir", title: "Songs for the choir", updated: "2026-12-24T08:15:00Z", pinned: false },
  { id: "stove", title: "The stove makes a noise", updated: "2026-12-24T07:02:00Z", pinned: false },
  { id: "letter", title: "Letter to the council", updated: "2026-12-23T18:40:00Z", pinned: false },
];

export default function ConversationListRenameAndDelete() {
  const [chats, setChats] = useState(saved);
  const [open, setOpen] = useState("choir");

  const change = (id: string, next: Partial<(typeof saved)[number]>) =>
    setChats((all) => all.map((chat) => (chat.id === id ? { ...chat, ...next } : chat)));

  const groups = groupByDate(chats, {
    getDate: (chat) => chat.updated,
    isPinned: (chat) => chat.pinned,
    now: "2026-12-24T10:00:00Z",
    timeZone: "UTC",
    locale: "en-US",
  });

  return (
    <ConversationList value={open} onValueChange={setOpen} className="max-w-72">
      {groups.map((group) => (
        <ConversationListGroup key={group.key} label={group.label}>
          {group.items.map(({ id, title, pinned }) => (
            <ConversationListItem
              key={id}
              value={id}
              title={title}
              href={`#${id}`}
              onRename={(next) => change(id, { title: next })}
            >
              <ConversationListActions>
                <ConversationListRename />
                <MenuItem onClick={() => change(id, { pinned: !pinned })}>
                  {pinned ? <PinOff /> : <Pin />}
                  {pinned ? "Unpin" : "Pin"}
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  variant="destructive"
                  onClick={() => setChats((all) => all.filter((chat) => chat.id !== id))}
                >
                  <Trash2 />
                  Delete
                </MenuItem>
              </ConversationListActions>
            </ConversationListItem>
          ))}
        </ConversationListGroup>
      ))}
    </ConversationList>
  );
}
