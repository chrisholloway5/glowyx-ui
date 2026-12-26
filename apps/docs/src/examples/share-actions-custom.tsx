"use client";

import { ShareActions, type ShareService } from "glowyx-ui";
import { MessagesSquare } from "lucide-react";

const harbour: ShareService = {
  id: "harbour-social",
  label: "Post on Harbour Social",
  icon: <MessagesSquare aria-hidden="true" />,
  href: (url, title) =>
    `https://harbour-social.example/new?${new URLSearchParams({ link: url, text: title })}`,
};

export default function ShareActionsCustom() {
  return (
    <ShareActions
      show="text"
      actions={["copy", harbour, "email"]}
      url="https://kelpworth.example/events/open-day"
      title="Open day at the yard: tea, tar & 30 boats"
    />
  );
}
