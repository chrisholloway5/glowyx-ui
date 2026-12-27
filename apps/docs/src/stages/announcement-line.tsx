"use client";

import { Button, useDismissed } from "glowyx-ui";
import {
  AnnouncementLine,
  type AnnouncementLineProps,
} from "../blocks/announcement-line/announcement-line";
import { message as ourMessage } from "../blocks/announcement-line/announcement-line-data";

/** The line over the place of a page. Whoever closes it here can have it back. */
export default function AbovePage({ message = ourMessage, ...props }: AnnouncementLineProps) {
  const { dismissed, restore } = useDismissed("announcement-line", { version: message?.id });
  return (
    <>
      <AnnouncementLine message={message} {...props} />
      <div className="flex min-h-72 flex-col items-center justify-center gap-4 px-6 py-12 text-center text-muted-foreground">
        <p>{dismissed ? "It stays closed at the next visits." : "Your header begins here."}</p>
        {dismissed && (
          <Button variant="outline" onClick={restore}>
            Show it again
          </Button>
        )}
      </div>
    </>
  );
}
