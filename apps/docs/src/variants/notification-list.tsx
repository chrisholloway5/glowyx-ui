import {
  Avatar,
  AvatarFallback,
  Button,
  NotificationActions,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  NotificationTime,
} from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type notificationList from "../content/items/notification-list.ts";

export default function NotificationListVariant({
  density,
  state,
  media,
  actions,
}: CombinationOf<typeof notificationList>) {
  return (
    <NotificationList
      density={density}
      label={`${density}, ${state}, ${media}, ${actions}`}
      className="w-80 max-w-full"
    >
      <NotificationItem
        href="#plan"
        unread={state === "unread"}
        selected={state === "selected"}
        // Only what has something to do has a menu.
        onUnreadChange={actions === "menu" ? () => {} : undefined}
      >
        {media === "avatar" && (
          <NotificationMedia badge={<CheckIcon />} tone="success">
            <Avatar>
              <AvatarFallback>AS</AvatarFallback>
            </Avatar>
          </NotificationMedia>
        )}
        {media === "icon" && (
          <NotificationMedia tone="success">
            <CheckIcon />
          </NotificationMedia>
        )}
        <NotificationContent quote="We can start on Monday.">
          <b>Ana Silva</b> approved <b>Plan</b>
        </NotificationContent>
        <NotificationTime value="2026-12-18T15:20:00Z" />
        {actions !== "none" && (
          <NotificationActions>
            {actions === "buttons" && (
              <>
                <Button size="sm">Thank</Button>
                <Button size="sm" variant="outline">
                  Reply
                </Button>
              </>
            )}
          </NotificationActions>
        )}
      </NotificationItem>
    </NotificationList>
  );
}
