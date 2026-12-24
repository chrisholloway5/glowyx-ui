"use client";

import { ConversationList, ConversationListGroup, ConversationListItem } from "glowyx-ui";
import { useState } from "react";

const subjects = ["Rhubarb", "Train to Oslo", "Crossword", "Window seals", "Dance steps"];
const all = Array.from({ length: 60 }, (_, i) => ({
  id: `chat-${i}`,
  title: `${subjects[i % subjects.length]}, part ${Math.floor(i / subjects.length) + 1}`,
}));

export default function ConversationListOlder() {
  const [open, setOpen] = useState("chat-0");
  const [chats, setChats] = useState(all.slice(0, 20));

  async function loadOlder() {
    // Stands for your own request.
    await new Promise((resolve) => setTimeout(resolve, 700));
    setChats((last) => all.slice(0, last.length + 20));
  }

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls can be reached with Tab
    <section aria-label="Past chats" tabIndex={0} className="h-80 w-full max-w-72 overflow-y-auto">
      <ConversationList
        value={open}
        onValueChange={setOpen}
        hasMore={chats.length < all.length}
        onLoadMore={loadOlder}
      >
        <ConversationListGroup label="Previous 30 days">
          {chats.map(({ id, title }) => (
            <ConversationListItem key={id} value={id} title={title} href={`#${id}`} />
          ))}
        </ConversationListGroup>
      </ConversationList>
    </section>
  );
}
