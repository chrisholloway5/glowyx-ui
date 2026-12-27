"use client";

import {
  Button,
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterFooter,
  NotificationCenterHeader,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  toast,
} from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

const files = ["Budget 2027", "Members", "Planting plan", "Minutes of May"];

export default function NotificationCenterDrawer() {
  const [kept, setKept] = useState<{ id: number; file: string }[]>([]);
  const [unseen, setUnseen] = useState(0);

  function finish() {
    const id = kept.length;
    const file = files[id % files.length] ?? "";
    toast.success(`Your export of ${file} is ready`);
    // Whoever misses the toast finds it behind the bell.
    setKept([{ id, file }, ...kept]);
    setUnseen(unseen + 1);
  }

  return (
    <div className="flex items-center gap-4">
      <Button variant="outline" onClick={finish}>
        Export a file
      </Button>
      <NotificationCenter form="drawer" unseen={unseen} onSeen={() => setUnseen(0)}>
        <NotificationCenterTrigger variant="outline" />
        <NotificationCenterContent>
          <NotificationCenterHeader />
          <NotificationCenterBody>
            <NotificationList labels={{ empty: "Exports that are ready stand here." }}>
              {kept.map(({ id, file }) => (
                <NotificationItem key={id} href={`#export-${id}`}>
                  <NotificationMedia tone="success">
                    <CheckIcon />
                  </NotificationMedia>
                  <NotificationContent>
                    Your export of <b>{file}</b> is ready
                  </NotificationContent>
                </NotificationItem>
              ))}
            </NotificationList>
          </NotificationCenterBody>
          <NotificationCenterFooter>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setKept([])}
              disabled={kept.length === 0}
              focusableWhenDisabled
            >
              Clear all
            </Button>
          </NotificationCenterFooter>
        </NotificationCenterContent>
      </NotificationCenter>
    </div>
  );
}
