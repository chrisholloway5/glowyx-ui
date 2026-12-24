"use client";

import { Button, useDocumentTitle, useFavicon } from "glowyx-ui";
import { MessageSquareIcon } from "lucide-react";
import { useState } from "react";

export default function UseFaviconBasic() {
  const [unread, setUnread] = useState(0);
  const isNew = unread > 0;
  useFavicon({ badge: isNew });
  // The dot is only for the eye, and some browsers never show it.
  useDocumentTitle((title) => (isNew ? `(${unread}) ${title}` : title));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="rounded-lg border border-border bg-muted px-3 pt-2">
        <div className="flex w-52 max-w-full items-center gap-2.5 rounded-t-lg bg-background px-3 py-2 text-sm">
          <span className="relative flex size-5 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <MessageSquareIcon aria-hidden className="size-3" />
            {isNew && (
              <span className="-end-1 -top-1 absolute size-2.5 rounded-full border-2 border-background bg-destructive forced-colors:bg-[Highlight]" />
            )}
          </span>
          <span className="truncate">{isNew ? `(${unread}) Team chat` : "Team chat"}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setUnread(unread + 1)}>
          Receive a message
        </Button>
        <Button
          variant="outline"
          disabled={!isNew}
          focusableWhenDisabled
          onClick={() => setUnread(0)}
        >
          Read them all
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">Look at the real tab of this page as well.</p>
    </div>
  );
}
