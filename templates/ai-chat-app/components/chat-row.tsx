"use client";

import {
  ConversationListActions,
  ConversationListItem,
  type ConversationListItemProps,
  ConversationListRename,
} from "glowyx-ui";
import { chatHref } from "@/content/site";
import { rename, useAnswering } from "@/lib/chats";
import type { Head } from "@/lib/types";
import { ChatActions } from "./chat-actions";

interface ChatRowProps extends Omit<ConversationListItemProps, "value" | "title"> {
  head: Head;
  isOpen?: boolean;
}

/** One conversation in a list, with its menu. */
export function ChatRow({ head, isOpen = false, ...props }: ChatRowProps) {
  const isAnswering = useAnswering(head.id);
  return (
    <ConversationListItem
      value={head.id}
      title={head.title}
      href={chatHref(head.id)}
      status={isAnswering ? "running" : "done"}
      onRename={(title) => rename(head.id, title)}
      {...props}
    >
      <ConversationListActions>
        <ConversationListRename />
        <ChatActions head={head} isOpen={isOpen} />
      </ConversationListActions>
    </ConversationListItem>
  );
}
