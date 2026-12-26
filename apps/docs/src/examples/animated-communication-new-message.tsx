"use client";

import { AnimatedBellIcon, Button, IconButton } from "glowyx-ui";
import { useState } from "react";

export default function AnimatedCommunicationNewMessage() {
  const [unread, setUnread] = useState(2);
  const [received, setReceived] = useState(0);

  function receive() {
    setUnread(unread + 1);
    setReceived(received + 1);
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <IconButton
        label="Messages"
        variant="outline"
        badge={unread}
        badgeLabel={(count) => `${count} unread`}
        onClick={() => setUnread(0)}
      >
        {/* It rings once for each new message, and never by itself. */}
        <AnimatedBellIcon playKey={received} />
      </IconButton>
      <Button variant="secondary" size="sm" onClick={receive}>
        Receive a message
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {unread === 0 ? "Nothing new" : `${unread} unread`}
      </p>
    </div>
  );
}
