"use client";

import {
  AvatarFallback,
  IconButton,
  Message,
  MessageAuthor,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
  MessageTime,
  TooltipProvider,
} from "glowyx-ui";
import { Copy, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";

const turns = [
  {
    id: "m1",
    at: "2026-12-24T09:12:00Z",
    text: "Water it once a week and let the soil dry out in between. In winter, every second week is enough.",
  },
  {
    id: "m2",
    at: "2026-12-24T09:13:00Z",
    text: "Yes, those brown tips come from dry air. Move it away from the radiator first, and see whether the new leaves stay green.",
  },
];

export default function MessageActionsRow() {
  return (
    <TooltipProvider>
      <div className="w-full max-w-xl">
        {turns.map(({ id, at, text }) => (
          <Message key={id} messageId={id} from="assistant">
            <MessageAvatar>
              <AvatarFallback>A</AvatarFallback>
            </MessageAvatar>
            <MessageHeader>
              <MessageAuthor />
              <MessageTime value={at} locale="en-GB" timeZone="UTC" />
            </MessageHeader>
            <MessageContent>{text}</MessageContent>
            <MessageFooter className="-ms-2">
              <IconButton size="sm" label="Copy">
                <Copy />
              </IconButton>
              <IconButton size="sm" label="Good answer">
                <ThumbsUp />
              </IconButton>
              <IconButton size="sm" label="Bad answer">
                <ThumbsDown />
              </IconButton>
              <IconButton size="sm" label="Try again">
                <RotateCcw />
              </IconButton>
            </MessageFooter>
          </Message>
        ))}
      </div>
    </TooltipProvider>
  );
}
