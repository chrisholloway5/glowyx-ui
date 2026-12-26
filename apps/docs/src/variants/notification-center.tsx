import {
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterHeader,
  NotificationCenterTabs,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { CheckIcon, MessageSquareIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type notificationCenter from "../content/items/notification-center.ts";

type Combination = CombinationOf<typeof notificationCenter>;

const tabs = [
  { value: "all", label: "All", count: 2 },
  { value: "mentions", label: "Mentions", count: 0 },
];

function Body({ state }: Pick<Combination, "state">) {
  return (
    <NotificationCenterBody
      loading={state === "loading"}
      error={state === "error" ? "No connection" : undefined}
      onLoadMore={state === "error" ? async () => {} : undefined}
    >
      <NotificationList>
        {state === "filled" && (
          <>
            <NotificationItem href="#plan" unread>
              <NotificationMedia tone="info">
                <MessageSquareIcon />
              </NotificationMedia>
              <NotificationContent>
                <b>Ana Silva</b> commented on <b>Plan</b>
              </NotificationContent>
            </NotificationItem>
            <NotificationItem href="#budget">
              <NotificationMedia tone="success">
                <CheckIcon />
              </NotificationMedia>
              <NotificationContent>
                Your export of <b>Budget</b> is ready
              </NotificationContent>
            </NotificationItem>
          </>
        )}
      </NotificationList>
    </NotificationCenterBody>
  );
}

/** The bell, and below it the parts as they stand in the window, which would lie over the whole table. */
export default function NotificationCenterVariant({ state, tabs: hasTabs, trigger }: Combination) {
  return (
    <div className="flex w-80 max-w-full flex-col items-end gap-2">
      <NotificationCenter unseen={state === "filled" ? 2 : 0}>
        <NotificationCenterTrigger variant={trigger} />
      </NotificationCenter>
      <div className="w-full rounded-xl border border-border bg-popover text-popover-foreground">
        <NotificationCenterHeader headingLevel={3} />
        {hasTabs === "with" ? (
          <NotificationCenterTabs tabs={tabs}>
            {() => <Body state={state} />}
          </NotificationCenterTabs>
        ) : (
          <Body state={state} />
        )}
      </div>
    </div>
  );
}
