"use client";

import { ConversationList, ConversationListGroup, ConversationListItem } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const chats = [
  { id: "roof", title: "Who repairs a slate roof" },
  { id: "chess", title: "Chess openings for beginners" },
  { id: "violin", title: "Renting a violin for a child" },
];

/** Stands for your router's link, such as the one from next/link. */
function Link({
  to,
  onFollow,
  onClick,
  ...props
}: ComponentProps<"a"> & { to: string; onFollow: (to: string) => void }) {
  return (
    <a
      {...props}
      href={to}
      onClick={(event) => {
        onClick?.(event);
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onFollow(to);
      }}
    />
  );
}

export default function ConversationListWithRouterLinks() {
  // Your router knows it: usePathname() in Next.js, for example.
  const [path, setPath] = useState("/chat/chess");
  return (
    <ConversationList value={path.replace("/chat/", "")} className="max-w-72">
      <ConversationListGroup label="Today">
        {chats.map(({ id, title }) => (
          <ConversationListItem
            key={id}
            value={id}
            title={title}
            render={<Link to={`/chat/${id}`} onFollow={setPath} />}
          />
        ))}
      </ConversationListGroup>
    </ConversationList>
  );
}
