"use client";

import {
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterHeader,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { GiftIcon, KeyboardIcon, MapIcon, MoonIcon } from "lucide-react";
import { useState } from "react";

const labels = {
  title: "What's new",
  trigger: (unseen: number) => (unseen > 0 ? "What's new, not seen yet" : "What's new"),
};

export default function NotificationCenterWhatsNew() {
  const [unseen, setUnseen] = useState(1);
  return (
    <NotificationCenter unseen={unseen} onSeen={() => setUnseen(0)} labels={labels}>
      <NotificationCenterTrigger dot>
        <GiftIcon />
      </NotificationCenterTrigger>
      <NotificationCenterContent>
        <NotificationCenterHeader />
        <NotificationCenterBody>
          <NotificationList label="What's new">
            <NotificationItem href="#maps">
              <NotificationMedia tone="brand">
                <MapIcon />
              </NotificationMedia>
              <NotificationContent quote="Draw your beds on a map, and give each of them its plants.">
                <b>Maps of your garden</b>
              </NotificationContent>
            </NotificationItem>
            <NotificationItem href="#dark">
              <NotificationMedia tone="info">
                <MoonIcon />
              </NotificationMedia>
              <NotificationContent quote="It follows your system, or your choice in the settings.">
                <b>Dark mode</b>
              </NotificationContent>
            </NotificationItem>
            <NotificationItem href="#keys">
              <NotificationMedia tone="info">
                <KeyboardIcon />
              </NotificationMedia>
              <NotificationContent quote="Press the question mark on any page to see all of them.">
                <b>Keys for everything</b>
              </NotificationContent>
            </NotificationItem>
          </NotificationList>
        </NotificationCenterBody>
      </NotificationCenterContent>
    </NotificationCenter>
  );
}
