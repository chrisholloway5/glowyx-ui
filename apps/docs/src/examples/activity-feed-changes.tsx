import { type ActivityEntry, ActivityFeed } from "glowyx-ui";
import { SendIcon } from "lucide-react";

const ana = { name: "Ana Silva" };
const ben = { name: "Ben Okoro" };

const history: ActivityEntry[] = [
  {
    id: "4",
    actor: ana,
    action: "updated the invoice",
    time: "2026-12-18T15:20:00Z",
    changes: [
      { field: "Status", from: "Draft", to: "Sent" },
      { field: "Due date", to: "15 January 2027" },
    ],
  },
  {
    id: "3",
    actor: ben,
    action: "changed the terms",
    time: "2026-12-18T11:02:00Z",
    changes: [
      {
        field: "Terms",
        from: "Payment within 14 days.",
        to: "Payment within 30 days of the date on this invoice. If you pay within 10 days, take two percent off the total. After 30 days we may charge interest at four percent a year, counted from the day after it was due.",
      },
      { field: "Discount", from: "5 percent" },
    ],
  },
  {
    id: "2",
    icon: <SendIcon />,
    tone: "info",
    action: "sent a copy to",
    target: { label: "accounts@harbour.example" },
    time: "2026-12-17T16:45:00Z",
  },
  {
    id: "1",
    actor: ana,
    action: "created the invoice",
    time: "2026-12-17T16:40:00Z",
  },
];

export default function ActivityFeedChanges() {
  return <ActivityFeed items={history} label="History of invoice 1042" className="max-w-xl" />;
}
