"use client";

import { MenuItem, MenuSeparator, toastUndo } from "glowyx-ui";
import { Pin, PinOff, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { pages, pathOf } from "@/content/site";
import { drop, pin } from "@/lib/chats";
import type { Head } from "@/lib/types";

/** Deletes a conversation, and says so with a button that brings it back. */
export async function dropWithUndo({ id, title }: Pick<Head, "id" | "title">) {
  const bringBack = await drop(id);
  if (bringBack) toastUndo({ title: `“${title}” is deleted`, onUndo: bringBack, shortcut: true });
}

interface ChatActionsProps {
  head: Head;
  /** Whether it is the one that is open, which is left when it is deleted. */
  isOpen?: boolean;
}

/** What can be done with a conversation, for its menu in a list and for the one above it. */
export function ChatActions({ head, isOpen = false }: ChatActionsProps) {
  const router = useRouter();
  return (
    <>
      <MenuItem onClick={() => void pin(head.id, !head.pinned)}>
        {head.pinned ? <PinOff /> : <Pin />}
        {head.pinned ? "Unpin" : "Pin"}
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        variant="destructive"
        onClick={() => {
          if (isOpen) router.push(pathOf(pages.start.href));
          void dropWithUndo(head);
        }}
      >
        <Trash2 />
        Delete
      </MenuItem>
    </>
  );
}
