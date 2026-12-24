"use client";

import { IconButton } from "glowyx-ui";
import { Bell, Inbox, ShoppingBag } from "lucide-react";
import { useState } from "react";

export default function IconButtonBadge() {
  const [unread, setUnread] = useState(3);
  return (
    <div className="flex gap-3">
      <IconButton
        label="Messages"
        variant="outline"
        badge={unread}
        badgeLabel={(count) => `${count} unread`}
        onClick={() => setUnread(0)}
      >
        <Inbox />
      </IconButton>
      <IconButton label="Orders" variant="outline" badge={128}>
        <ShoppingBag />
      </IconButton>
      <IconButton label="Alerts" variant="outline" badge>
        <Bell />
      </IconButton>
    </div>
  );
}
