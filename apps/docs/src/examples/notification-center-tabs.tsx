"use client";

import {
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterHeader,
  NotificationCenterTabs,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { AtSignIcon, MessageSquareIcon } from "lucide-react";
import { useState } from "react";

const people = ["Ana Silva", "Ben Okoro", "Li Wei"];
const all = Array.from({ length: 24 }, (_, at) => ({
  id: `n${at}`,
  name: people[at % 3] ?? "",
  isMention: at % 4 === 0,
}));

/** Stands for your server. The second request fails, as one does now and then. */
let requests = 0;
async function fetchNews(tab: string, from: number) {
  requests += 1;
  const fails = requests === 2;
  await new Promise((done) => setTimeout(done, 900));
  if (fails) throw new Error("No connection");
  return all.filter((each) => tab === "all" || each.isMention).slice(from, from + 8);
}

function News({ tab }: { tab: string }) {
  const [shown, setShown] = useState<typeof all>([]);
  const total = tab === "all" ? all.length : all.filter((each) => each.isMention).length;
  return (
    <NotificationCenterBody
      hasMore={shown.length < total}
      loaded={shown.length}
      onLoadMore={async () => {
        const next = await fetchNews(tab, shown.length);
        setShown((before) => [...before, ...next]);
      }}
    >
      <NotificationList>
        {shown.map(({ id, name, isMention }) => (
          <NotificationItem key={id} href={`#${id}`}>
            <NotificationMedia tone={isMention ? "brand" : "info"}>
              {isMention ? <AtSignIcon /> : <MessageSquareIcon />}
            </NotificationMedia>
            <NotificationContent>
              <b>{name}</b> {isMention ? "mentioned you in" : "commented on"} <b>Planting plan</b>
            </NotificationContent>
          </NotificationItem>
        ))}
      </NotificationList>
    </NotificationCenterBody>
  );
}

export default function NotificationCenterTabsExample() {
  return (
    <NotificationCenter>
      <NotificationCenterTrigger variant="outline" />
      <NotificationCenterContent>
        <NotificationCenterHeader />
        <NotificationCenterTabs
          tabs={[
            { value: "all", label: "All" },
            { value: "mentions", label: "Mentions", count: 6 },
            { value: "archive", label: "Archive" },
          ]}
        >
          {(tab) =>
            tab === "archive" ? (
              <NotificationCenterBody>
                <NotificationList labels={{ empty: "What you archive is kept here." }} />
              </NotificationCenterBody>
            ) : (
              <News tab={tab} />
            )
          }
        </NotificationCenterTabs>
      </NotificationCenterContent>
    </NotificationCenter>
  );
}
