"use client";

import { Button, useDocumentTitle } from "glowyx-ui";
import { MailIcon } from "lucide-react";
import { useState } from "react";

const withCount = (unread: number, title: string) => (unread > 0 ? `(${unread}) ${title}` : title);

export default function UseDocumentTitleBasic() {
  const [unread, setUnread] = useState(3);
  useDocumentTitle((title) => withCount(unread, title));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="rounded-lg border border-border bg-muted px-3 pt-2">
        <div className="flex w-52 max-w-full items-center gap-2 rounded-t-lg bg-background px-3 py-2 text-sm">
          <MailIcon aria-hidden className="size-4 shrink-0 text-primary" />
          <span className="truncate">{withCount(unread, "Inbox")}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setUnread(unread + 1)}>
          Receive a message
        </Button>
        <Button
          variant="outline"
          disabled={unread === 0}
          focusableWhenDisabled
          onClick={() => setUnread(0)}
        >
          Read them all
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">The real tab of this page counts along.</p>
    </div>
  );
}
