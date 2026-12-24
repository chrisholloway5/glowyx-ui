"use client";

import { Avatar, AvatarFallback, AvatarImage, AvatarMark } from "glowyx-ui";

const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#c7d2fe"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>',
)}`;

const logo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#0f766e"/><path d="M22 66 48 26l26 40z" fill="#ccfbf1"/></svg>',
)}`;

export default function AvatarExtrasMark() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <AvatarMark mark={<span className="bg-success" />} label="Online">
        <Avatar size="lg">
          <AvatarImage src={portrait} alt="Jo Doyle" />
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      </AvatarMark>
      {/* A ring, not only another colour: people who can't tell the colours apart see it too. */}
      <AvatarMark mark={<span className="border-3 border-muted-foreground" />} label="Away">
        <Avatar size="lg">
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      </AvatarMark>
      <AvatarMark
        mark={
          <Avatar>
            <AvatarImage src={logo} alt="" />
          </Avatar>
        }
        label="Fjordline Travel"
      >
        <Avatar size="lg">
          <AvatarFallback>MK</AvatarFallback>
        </Avatar>
      </AvatarMark>
      <AvatarMark mark={120} label={(count) => `${count} unread messages`} position="top-end">
        <Avatar size="lg" shape="square">
          <AvatarFallback>FT</AvatarFallback>
        </Avatar>
      </AvatarMark>
    </div>
  );
}
