import { IconTile } from "glowyx-ui";
import { CalendarClock, MessagesSquare, ShieldCheck } from "lucide-react";

const features = [
  {
    title: "Bookings that fit your week",
    text: "Say when you are open, and guests only see the times that are left.",
    Icon: CalendarClock,
  },
  {
    title: "Questions in one place",
    text: "Mail, chat and the form on your page all arrive in the same list.",
    Icon: MessagesSquare,
  },
  {
    title: "Your guests' data stays yours",
    text: "Export or delete everything with two clicks, at any time.",
    Icon: ShieldCheck,
  },
];

export default function IconTileFeatureList() {
  return (
    <ul className="flex max-w-md flex-col gap-6">
      {features.map(({ title, text, Icon }) => (
        <li key={title} className="flex items-start gap-4">
          <IconTile>
            <Icon />
          </IconTile>
          <div className="min-w-0">
            <h4 className="wrap-anywhere font-medium">{title}</h4>
            <p className="mt-1 text-muted-foreground text-sm">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
