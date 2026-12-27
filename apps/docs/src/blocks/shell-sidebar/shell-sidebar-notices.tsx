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
} from "glowyx-ui";
import type { RefObject } from "react";
import type { Notice, labels as ourLabels } from "./shell-sidebar-data";

export interface ShellSidebarNoticesProps {
  button: RefObject<HTMLButtonElement | null>;
  notices: readonly Notice[];
  /** The number on the bell. */
  count: number;
  onUnreadChange: (id: string, unread: boolean) => void;
  onSeen: () => void;
  labels: typeof ourLabels;
}

/** The bell and its list. Import nothing but types from here, or it comes along with every page. */
export function ShellSidebarNotices({
  button,
  notices,
  count,
  onUnreadChange,
  onSeen,
  labels,
}: ShellSidebarNoticesProps) {
  return (
    <NotificationCenter
      unseen={count}
      onSeen={onSeen}
      labels={{
        title: labels.notices,
        trigger: (some) => (some ? labels.noticesNew(some) : labels.notices),
        arrived: labels.noticesCame,
        close: labels.closeNotices,
      }}
    >
      <NotificationCenterTrigger ref={button} />
      <NotificationCenterContent>
        <NotificationCenterHeader />
        <NotificationCenterBody>
          <NotificationList label={labels.notices} labels={labels.notice}>
            {notices.map(({ id, subject, text, href, unread }) => (
              <NotificationItem
                key={id}
                href={href}
                unread={unread}
                onUnreadChange={(next) => onUnreadChange(id, next)}
              >
                <NotificationContent>
                  <b>{subject}</b> {text}
                </NotificationContent>
              </NotificationItem>
            ))}
          </NotificationList>
        </NotificationCenterBody>
      </NotificationCenterContent>
    </NotificationCenter>
  );
}
